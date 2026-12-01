<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { commands } from "@/services/cmds";
import { showError } from "@/services/errors";
import { label } from "@/labels";
import {
  chapterPercent,
  chapterTitle,
  courseInfo,
  courseTitle,
  taskHeadline,
} from "@/composables/useCourseStatus";

const ZOOM_LEVELS = [
  0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1.0, 1.1, 1.25, 1.5, 1.75, 2.0, 2.5,
  3.0, 4.0, 5.0,
];

const zoomIndex = ref(5);
const zoomText = computed(
  () => `${Math.round((ZOOM_LEVELS[zoomIndex.value] ?? 1) * 100)}%`,
);

const url = ref("");
const back = ref(false);
const forward = ref(false);
const busy = ref(false);
let unlistenUrl: UnlistenFn | null = null;

const stateLabel = computed(() => {
  switch (courseInfo.value.state) {
    case "executing":
      return label("stateRunning");
    case "finished":
      return label("stateFinished");
    default:
      return label("stateIdle");
  }
});

const refreshNav = async () => {
  const [canBack, canForward, current] = await Promise.all([
    commands.canGoBack(),
    commands.canGoForward(),
    commands.currentUrl(),
  ]);
  back.value = canBack;
  forward.value = canForward;
  url.value = current ?? "";
};

const run = async (action: () => Promise<unknown>, message: string) => {
  if (busy.value) return;
  busy.value = true;
  try {
    await action();
  } catch (error) {
    await showError(message, error);
  } finally {
    busy.value = false;
  }
};

const goBack = () => run(() => commands.goBack(), label("errGoBack"));
const goForward = () => run(() => commands.goForward(), label("errGoForward"));
const reload = () => run(() => commands.reload(), label("errReload"));
const home = () => run(() => commands.goHome(), label("errGoHome"));

watch(zoomIndex, (index) => {
  void commands
    .setZoom(ZOOM_LEVELS[index])
    .catch((error) => showError(label("errZoom"), error));
});

/**
 * `set_zoom` 只作用于已创建的超星 Webview；主界面挂载时它可能还没建好，
 * 因此失败时静默重试一次，而不是弹错误框。
 */
const applyZoom = async (retry: boolean) => {
  try {
    await commands.setZoom(ZOOM_LEVELS[zoomIndex.value]);
  } catch (error) {
    if (!retry) {
      console.warn("设置初始缩放失败:", error);
      return;
    }
    globalThis.setTimeout(() => void applyZoom(false), 1500);
  }
};

onMounted(async () => {
  await refreshNav().catch((error) => showError(label("errBrowserState"), error));
  // 旧界面靠挂载后的一次 watch 下发 80%，这里显式下发，避免界面显示 80% 而页面仍按 100% 渲染。
  void applyZoom(true);
  try {
    unlistenUrl = await listen<string>("url-update", (event) => {
      url.value = event.payload;
      void refreshNav();
    });
  } catch (error) {
    // 设计预览（?demo）没有 Tauri 事件系统；正式运行不会走到这里。
    console.error("注册 URL 监听失败:", error);
  }
});

onUnmounted(() => {
  unlistenUrl?.();
});
</script>

<template>
  <section class="card console rise">
    <div class="console__head">
      <div class="console__dot">
        <span class="dot" :class="{ 'is-live': courseInfo.state === 'executing', 'is-done': courseInfo.state === 'finished' }" />
      </div>
      <div class="console__meta">
        <p class="card__title truncate">{{ courseTitle }}</p>
        <p class="card__sub truncate">{{ chapterTitle }}</p>
      </div>
      <span class="chip">{{ stateLabel }}</span>
    </div>

    <div class="console__progress">
      <div class="console__progress-head">
        <span class="tiny truncate">{{ taskHeadline }}</span>
        <span class="console__percent">{{ chapterPercent }}%</span>
      </div>
      <div class="meter">
        <span class="meter__fill" :style="{ width: `${chapterPercent}%` }" />
      </div>
    </div>

    <div class="console__nav">
      <button type="button" class="btn btn--icon" :disabled="!back || busy" :aria-label="label('navBack')" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M14.5 5 8 12l6.5 7" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button type="button" class="btn btn--icon" :disabled="!forward || busy" :aria-label="label('navForward')" @click="goForward">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M9.5 5 16 12l-6.5 7" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button type="button" class="btn btn--icon" :disabled="busy" :aria-label="label('refresh')" @click="reload">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M19 12a7 7 0 1 1-2.05-4.95M19 4v4h-4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button type="button" class="btn btn--icon" :disabled="busy" :aria-label="label('navHome')" @click="home">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-8Z" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      <div class="console__url">
        <span class="mono truncate">{{ url || label("noPageLoaded") }}</span>
      </div>

      <div class="console__zoom">
        <button type="button" class="btn btn--icon" :disabled="zoomIndex === 0" :aria-label="label('zoomOut')" @click="zoomIndex--">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path d="M6 12h12" stroke-linecap="round" />
          </svg>
        </button>
        <span class="console__zoom-text">{{ zoomText }}</span>
        <button
          type="button"
          class="btn btn--icon"
          :disabled="zoomIndex === ZOOM_LEVELS.length - 1"
          :aria-label="label('zoomIn')"
          @click="zoomIndex++"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path d="M12 6v12M6 12h12" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.console {
  display: flex;
  flex-direction: column;
  flex: 0 0 auto;
  padding: 16px 18px 14px;
  gap: 12px;
}

.console__head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.console__dot {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border-radius: var(--a-radius-xs);
  background: var(--a-track-2);
  border: 1px solid var(--a-hairline);
}

.console__meta {
  min-width: 0;
  flex: 1;
}

.console__progress {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.console__progress-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.console__percent {
  font-size: 12px;
  font-weight: 650;
  color: var(--a-accent);
}

.console__nav {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px;
  border-radius: var(--a-radius-md);
  background: var(--a-track-2);
  border: 1px solid var(--a-hairline);
}

.console__url {
  flex: 1;
  min-width: 0;
  height: 28px;
  display: flex;
  align-items: center;
  padding: 0 10px;
  border-radius: var(--a-radius-xs);
  background: var(--a-panel);
  border: 1px solid var(--a-hairline);
  color: var(--a-ink-3);
}

.console__zoom {
  display: flex;
  align-items: center;
  gap: 2px;
}

.console__zoom-text {
  min-width: 38px;
  text-align: center;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--a-ink-2);
}
</style>
