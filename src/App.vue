<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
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
const order: AuroraView[] = ["course", "settings", "guide"];
const transitionName = ref("view-forward");
const goTo = (next: AuroraView) => {
  if (next === view.value) return;
  transitionName.value =
    order.indexOf(next) >= order.indexOf(view.value) ? "view-forward" : "view-back";
  view.value = next;
};
const ready = ref(false);

const initialView = (): AuroraView => {
  if (!new URLSearchParams(location.search).has("demo")) return "course";
  const requested = new URLSearchParams(location.search).get("view");
  return requested === "settings" || requested === "guide" ? requested : "course";
};
view.value = initialView();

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
      <Rail :model-value="view" @update:model-value="goTo" />

      <div class="pane" :class="{ 'is-hidden': !ready }">
        <span :key="view" class="pane-beam" aria-hidden="true" />
        <CourseView v-if="view === 'course'" @navigate="goTo" />
        <SettingsView v-else-if="view === 'settings'" />
        <GuideView v-else />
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
