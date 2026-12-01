<script setup lang="ts">
import { emitTo } from "@tauri-apps/api/event";
import { gsap } from "gsap";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { commands } from "@/services/cmds";
import { showError } from "@/services/errors";

const props = defineProps<{
  preview?: boolean;
  downloadProgress?: { downloaded: number; total: number | null };
  previewProgress?: number;
  failed?: boolean;
}>();

const emit = defineEmits<{ finished: [] }>();

const backdrop = ref<HTMLElement | null>(null);
const dialog = ref<HTMLElement | null>(null);
let animation: gsap.core.Timeline | null = null;
let closing = false;
const cancelling = ref(false);

const progress = computed(() => {
  if (props.preview) return props.previewProgress ?? 0;
  if (!props.downloadProgress) return 0;
  const { downloaded, total } = props.downloadProgress;
  return total ? Math.min(100, Math.floor((downloaded / total) * 100)) : 0;
});

const percent = computed(
  () => `${Math.round(Math.min(Math.max(progress.value ?? 0, 0), 100))}%`,
);

onMounted(() => {
  animation = gsap
    .timeline()
    .fromTo(
      backdrop.value,
      { opacity: 0, backdropFilter: "blur(0px)" },
      { opacity: 1, backdropFilter: "blur(16px)", duration: 0.4, ease: "power2.out" },
      0,
    )
    .fromTo(
      dialog.value,
      { opacity: 0, scale: 0.92, y: 16, filter: "blur(8px)" },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        filter: "blur(0px)",
        duration: 0.6,
        ease: "elastic.out(1, 0.78)",
      },
      0.06,
    );
});

const finish = () => {
  if (closing) return;
  closing = true;
  animation?.kill();
  animation = gsap
    .timeline({ onComplete: () => emit("finished") })
    .to(dialog.value, {
      opacity: 0,
      scale: 0.94,
      filter: "blur(8px)",
      duration: 0.26,
      ease: "power2.in",
    })
    .to(backdrop.value, { opacity: 0, backdropFilter: "blur(0px)", duration: 0.3 }, "<0.04");
};

watch(
  () => props.failed,
  (failed) => {
    if (failed) finish();
  },
);

const cancel = async () => {
  if (cancelling.value) return;
  cancelling.value = true;
  try {
    let cancelled: boolean;
    if (props.preview) {
      await emitTo("main", "update-download-preview-cancelled");
      cancelled = true;
    } else {
      cancelled = await commands.cancelUpdateDownload();
    }
    if (cancelled) finish();
  } catch (error) {
    void showError("取消更新下载失败：", error);
  } finally {
    cancelling.value = false;
  }
};

onUnmounted(() => animation?.kill());
</script>

<template>
  <div ref="backdrop" class="shield">
    <section ref="dialog" class="glass" role="dialog" aria-modal="true" aria-label="更新下载">
      <div class="glass__highlight" aria-hidden="true" />
      <header class="head">
        <span class="head__dot" aria-hidden="true" />
        <h1 class="head__title">Downloading</h1>
        <span class="head__percent">{{ percent }}</span>
      </header>

      <div class="track" role="progressbar" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100">
        <span class="track__fill" :style="{ width: `${progress}%` }" />
        <span class="track__glow" :style="{ left: `${progress}%` }" aria-hidden="true" />
      </div>

      <footer class="actions">
        <button type="button" class="pill" :disabled="cancelling" @click="cancel">取消</button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.shield {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 4vmin;
  box-sizing: border-box;
  background-color: rgba(10, 12, 18, 0.26);
  pointer-events: auto;
  font-family:
    -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC",
    "Microsoft YaHei UI", system-ui, sans-serif;
}

.glass {
  position: relative;
  width: min(460px, 46vmin);
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px 22px 16px;
  border-radius: 24px;
  box-sizing: border-box;
  overflow: hidden;
  color: #0e1116;
  background:
    linear-gradient(155deg, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0.12) 46%, rgba(255, 255, 255, 0.2)),
    rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.38);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.7),
    0 28px 64px -18px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(34px) saturate(180%);
  -webkit-backdrop-filter: blur(34px) saturate(180%);
}

.glass__highlight {
  position: absolute;
  inset: -60% -20% auto;
  height: 120%;
  background: radial-gradient(60% 60% at 30% 0%, rgba(255, 255, 255, 0.5), transparent 70%);
  pointer-events: none;
  opacity: 0.65;
  mix-blend-mode: soft-light;
}

.head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.head__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: linear-gradient(180deg, #5b8cff, #3fd0d6);
  box-shadow: 0 0 0 3px rgba(91, 140, 255, 0.18);
}

.head__title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 650;
  flex: 1;
}

.head__percent {
  font-size: 12.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  color: color-mix(in srgb, var(--theme-brand) 80%, #000);
}

.track {
  position: relative;
  height: 8px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.34);
  overflow: hidden;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.12);
}

.track__fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 99px;
  background: linear-gradient(90deg, #5b8cff, #3fd0d6);
  transition: width 0.55s cubic-bezier(0.32, 0.72, 0, 1);
}

.track__glow {
  position: absolute;
  top: -6px;
  width: 16px;
  height: 20px;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(255, 255, 255, 0.9), transparent);
  transform: translateX(-50%);
  transition: left 0.55s cubic-bezier(0.32, 0.72, 0, 1);
}

.actions {
  display: flex;
  justify-content: flex-end;
}

.pill {
  height: 30px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.42);
  background: rgba(255, 255, 255, 0.34);
  color: inherit;
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s cubic-bezier(0.34, 1.4, 0.64, 1), background 0.2s ease;
}

.pill:hover {
  background: rgba(255, 255, 255, 0.5);
}

.pill:active {
  transform: scale(0.955);
}

:root[data-theme-mode="dark"] .glass {
  color: #f5f5f7;
  background:
    linear-gradient(155deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.04) 46%, rgba(255, 255, 255, 0.08)),
    rgba(20, 22, 28, 0.42);
  border-color: rgba(255, 255, 255, 0.18);
}

:root[data-theme-mode="dark"] .head__percent {
  color: #f5f5f7;
}

:root[data-theme-mode="dark"] .track {
  background: rgba(255, 255, 255, 0.16);
}

:root[data-theme-mode="dark"] .pill {
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.2);
}
</style>
