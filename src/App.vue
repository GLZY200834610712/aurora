<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from "vue";
import TitleBar from "@/components/aura/TitleBar.vue";
import Rail from "@/components/aura/Rail.vue";
import type { AuroraView } from "@/components/aura/types";
import StatusCard from "@/components/aura/StatusCard.vue";
import QuickCard from "@/components/aura/QuickCard.vue";
import CourseView from "@/views/CourseView.vue";
import SettingsView from "@/views/SettingsView.vue";
import GuideView from "@/views/GuideView.vue";
import { startCourseStatus, stopCourseStatus } from "@/composables/useCourseStatus";
import { label, labelLanguage, loadLabelLanguage } from "@/labels";
import { commands } from "@/services/cmds";
import { checkForUpdates } from "@/services/updater";
import appConfig from "../src-tauri/tauri.conf.json";

const view = ref<AuroraView>("course");
const views: AuroraView[] = ["course", "settings", "guide"];
const stageRef = ref<HTMLElement | null>(null);
const ready = ref(false);

const initialView = (): AuroraView => {
  if (!new URLSearchParams(location.search).has("demo")) return "course";
  const requested = new URLSearchParams(location.search).get("view");
  return requested === "settings" || requested === "guide" ? requested : "course";
};
view.value = initialView();

const railRect = (index: number): DOMRect => {
  const items = document.querySelectorAll<HTMLElement>(".rail__item");
  return items[index]?.getBoundingClientRect() ?? new DOMRect();
};

/**
 * 大视图切换：旧页面缩回它自己的侧栏图标，新页面从被点的图标里长出来。
 * 用 Web Animations 才能拿到图标与内容区的相对位置。
 */
const animateViews = (
  from: number,
  to: number,
  fromRect: DOMRect,
  toRect: DOMRect,
) => {
  const stage = stageRef.value;
  if (!stage) return;
  const panes = Array.from(stage.querySelectorAll<HTMLElement>(".view-pane"));
  const out = panes[from];
  const incoming = panes[to];
  if (!out || !incoming) return;

  const box = stage.getBoundingClientRect();
  const rel = (target: DOMRect) => ({
    x: target.left + target.width / 2 - (box.left + box.width / 2),
    y: target.top + target.height / 2 - (box.top + box.height / 2),
  });
  const home = rel(fromRect);
  const origin = rel(toRect);

  out.style.display = "flex";
  out.style.pointerEvents = "none";
  const collapse = out.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: `translate(${home.x}px, ${home.y}px) scale(0.06)`, opacity: 0 },
    ],
    { duration: 260, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
  );
  collapse.onfinish = () => {
    out.style.display = "none";
    out.style.pointerEvents = "";
    out.getAnimations().forEach((animation) => animation.cancel());
  };

  incoming.animate(
    [
      { transform: `translate(${origin.x}px, ${origin.y}px) scale(0.08)`, opacity: 0 },
      { transform: "none", opacity: 1 },
    ],
    {
      duration: 480,
      delay: 70,
      easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      fill: "both",
    },
  );

  const beam = document.querySelector<HTMLElement>(".pane-beam");
  if (beam) {
    beam.animate(
      [
        { opacity: 0, transform: "translateX(-6%) scaleX(0.7)" },
        { opacity: 0.85, offset: 0.35 },
        { opacity: 0, transform: "translateX(6%) scaleX(1.08)" },
      ],
      { duration: 620, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
    );
  }
};

type RailPayload = { index: number; rect: DOMRect; prevRect: DOMRect | null };

const goTo = (input: AuroraView | RailPayload) => {
  const target = typeof input === "string" ? input : views[input.index];
  if (!target || target === view.value) return;
  const from = views.indexOf(view.value);
  const to = views.indexOf(target);
  const fromRect =
    typeof input === "string" ? railRect(from) : (input.prevRect ?? railRect(from));
  const toRect = typeof input === "string" ? railRect(to) : input.rect;
  view.value = target;
  void nextTick(() => animateViews(from, to, fromRect, toRect));
};

let unlistenKeydown: (() => void) | undefined;

const onKeydown = (event: KeyboardEvent) => {
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && ["p", "s", "f"].includes(key)) {
    event.preventDefault();
    return;
  }
  if (!import.meta.env.DEV && (((event.ctrlKey || event.metaKey) && key === "r") || key === "f5")) {
    event.preventDefault();
  }
};

onMounted(async () => {
  globalThis.addEventListener("keydown", onKeydown);
  unlistenKeydown = () => globalThis.removeEventListener("keydown", onKeydown);



  await loadLabelLanguage().catch(() => undefined);
  await startCourseStatus().catch(() => undefined);
  void commands.currentUrl().catch(() => undefined);
  ready.value = true;

  // 启动后再查更新，避免和开屏动画、状态初始化抢主线程。
  globalThis.setTimeout(() => {
    void checkForUpdates(appConfig.version);
  }, 4000);
});

onUnmounted(() => {
  unlistenKeydown?.();
  stopCourseStatus();
});

const languageLabel = () => (labelLanguage.value === "zh" ? "中文" : "EN");
</script>

<template>
  <div class="aurora">
    <TitleBar :subtitle="languageLabel()" />

    <div class="shell-body">
      <Rail :model-value="view" @select="goTo" />

      <div class="pane" :class="{ 'is-hidden': !ready }">
        <span :key="view" class="pane-beam" aria-hidden="true" />
        <div ref="stageRef" class="view-stage">
          <div v-show="view === 'course'" class="view-pane">
            <CourseView @navigate="goTo" />
          </div>
          <div v-show="view === 'settings'" class="view-pane">
            <SettingsView />
          </div>
          <div v-show="view === 'guide'" class="view-pane">
            <GuideView />
          </div>
        </div>
      </div>

      <div class="pane pane--right">
        <div class="top-stack">
          <StatusCard />
          <QuickCard />
        </div>
        <div class="webview-slot">
          <div class="webview-hold" :aria-label="label('webviewSlot')">
            <p class="webview-hold__hint">{{ label("webviewPlaceholder") }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pane.is-hidden {
  opacity: 0;
}

.view-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.view-pane {
  position: relative;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  will-change: transform, opacity;
}

/* 右列宽度、留白与左起点由 aura.css 依据 --a-webview-left/width 计算；
   这里只负责把内容按 46vh / 48vh 切成两段，与 Rust 的 0.46H / 0.48H 对齐。 */

/* 上半区固定到 46vh，保证原生 Webview 的起点与 Rust 端的 0.46 比例一致。 */
.top-stack {
  flex: 0 0 calc(var(--a-webview-top) - var(--a-titlebar) - 16px);
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.webview-slot {
  flex: 0 0 var(--a-webview-height);
  height: var(--a-webview-height);
  width: var(--a-webview-width);
  margin-top: 16px;
}

.webview-hold {
  height: 100%;
  width: 100%;
  display: grid;
  place-items: center;
}
</style>
