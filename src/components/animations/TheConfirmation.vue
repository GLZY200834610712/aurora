<script setup lang="ts">
import { gsap } from "gsap";
import { onMounted, onUnmounted, ref } from "vue";
import { label, loadLabelLanguage } from "@/labels";

const props = defineProps<{
  message: string;
  title?: string | null;
  readSeconds?: number | null;
}>();
const emit = defineEmits<{ finished: [choice: boolean] }>();

const backdrop = ref<HTMLElement | null>(null);
const dialog = ref<HTMLElement | null>(null);
let animation: gsap.core.Timeline | null = null;
let closing = false;

const remaining = ref(props.readSeconds ?? 0);
const timer: { id?: ReturnType<typeof setInterval> } = {};

const startCountdown = () => {
  if (remaining.value <= 0) return;
  const deadline = Date.now() + remaining.value * 1000;
  timer.id = setInterval(() => {
    remaining.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    if (remaining.value <= 0) clearInterval(timer.id);
  }, 200);
};

onMounted(() => {
  void loadLabelLanguage().catch((cause) =>
    console.error("加载确认弹窗语言失败:", cause),
  );
  animation = gsap
    .timeline()
    .fromTo(
      backdrop.value,
      { opacity: 0, backdropFilter: "blur(0px) saturate(100%)" },
      {
        opacity: 1,
        backdropFilter: "blur(16px) saturate(150%)",
        duration: 0.4,
        ease: "power2.out",
      },
      0,
    )
    .fromTo(
      dialog.value,
      { opacity: 0, scale: 0.9, y: 18, filter: "blur(10px)" },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        filter: "blur(0px)",
        duration: 0.62,
        ease: "elastic.out(1, 0.78)",
      },
      0.06,
    );
  startCountdown();
});

const choose = (choice: boolean) => {
  if (closing || (choice && remaining.value > 0)) return;
  closing = true;
  clearInterval(timer.id);
  animation?.kill();
  animation = gsap
    .timeline({ onComplete: () => emit("finished", choice) })
    .to(dialog.value, {
      opacity: 0,
      scale: 0.94,
      y: 10,
      filter: "blur(8px)",
      duration: 0.26,
      ease: "power2.in",
    })
    .to(
      backdrop.value,
      { opacity: 0, backdropFilter: "blur(0px)", duration: 0.3 },
      "<0.04",
    );
};

onUnmounted(() => {
  clearInterval(timer.id);
  animation?.kill();
});
</script>

<template>
  <div ref="backdrop" class="shield">
    <section
      ref="dialog"
      class="glass"
      role="dialog"
      aria-modal="true"
      :aria-label="title ?? label('confirmation')"
    >
      <div class="glass__highlight" aria-hidden="true" />

      <header class="head">
        <span class="head__dot" aria-hidden="true" />
        <h1 class="head__title">{{ title ?? label("confirmation") }}</h1>
      </header>

      <div class="body">
        <p class="message">{{ message }}</p>
      </div>

      <footer class="actions">
        <div v-if="remaining > 0" class="countdown" aria-live="polite">
          <span class="countdown__value">{{ remaining }}</span>
          <span class="countdown__unit">s</span>
        </div>
        <button type="button" class="pill pill--ghost" @click="choose(false)">No</button>
        <button
          type="button"
          class="pill pill--accent"
          :disabled="remaining > 0"
          @click="choose(true)"
        >
          Yes
        </button>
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
  background: radial-gradient(120% 90% at 50% 0%, rgba(0, 0, 0, 0.28), rgba(0, 0, 0, 0.42));
  background-color: rgba(10, 12, 18, 0.28);
  pointer-events: auto;
  font-family:
    -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC",
    "Microsoft YaHei UI", system-ui, sans-serif;
}

.glass {
  position: relative;
  width: min(560px, 52vmin);
  max-height: 72vh;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 22px 22px 18px;
  border-radius: 26px;
  box-sizing: border-box;
  overflow: hidden;
  color: var(--glass-ink);
  background:
    linear-gradient(155deg, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0.12) 46%, rgba(255, 255, 255, 0.2)),
    rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.38);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.7),
    inset 0 -18px 34px rgba(255, 255, 255, 0.08),
    0 28px 64px -18px rgba(0, 0, 0, 0.55),
    0 2px 8px rgba(0, 0, 0, 0.18);
  backdrop-filter: blur(34px) saturate(180%);
  -webkit-backdrop-filter: blur(34px) saturate(180%);
  --glass-ink: #0e1116;
}

.glass__highlight {
  position: absolute;
  inset: -60% -20% auto;
  height: 120%;
  background: radial-gradient(60% 60% at 30% 0%, rgba(255, 255, 255, 0.55), transparent 70%);
  pointer-events: none;
  opacity: 0.7;
  mix-blend-mode: soft-light;
}

.head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;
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
  font-size: 15px;
  font-weight: 650;
  letter-spacing: 0.01em;
}

.body {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  padding: 0 6px;
  scrollbar-width: thin;
}

.body::-webkit-scrollbar {
  width: 6px;
}

.body::-webkit-scrollbar-thumb {
  background: rgba(120, 130, 150, 0.4);
  border-radius: 99px;
}

.message {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.62;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: color-mix(in srgb, var(--glass-ink) 82%, transparent);
  user-select: text;
}

.actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 4px;
}

.pill {
  height: 32px;
  min-width: 78px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.42);
  background: rgba(255, 255, 255, 0.34);
  color: var(--glass-ink);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    transform 0.22s cubic-bezier(0.34, 1.4, 0.64, 1),
    background 0.2s ease,
    box-shadow 0.2s ease;
}

.pill:hover {
  background: rgba(255, 255, 255, 0.5);
}

.pill:active {
  transform: scale(0.955);
}

.pill--accent {
  border-color: color-mix(in srgb, var(--theme-brand) 70%, #fff);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--theme-brand) 82%, #fff),
    var(--theme-brand)
  );
  color: #fff;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.45),
    0 10px 22px -12px color-mix(in srgb, var(--theme-brand) 80%, transparent);
}

.pill--accent:hover {
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--theme-brand) 70%, #fff),
    color-mix(in srgb, var(--theme-brand) 92%, #000)
  );
}

.pill:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
}

.countdown {
  display: inline-flex;
  align-items: baseline;
  gap: 2px;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.28);
  border: 1px solid rgba(255, 255, 255, 0.4);
  font-variant-numeric: tabular-nums;
  font-size: 12.5px;
  font-weight: 650;
}

.countdown__unit {
  font-size: 10px;
  opacity: 0.6;
}

:root[data-theme-mode="dark"] .glass {
  color: #f5f5f7;
  background:
    linear-gradient(155deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.04) 46%, rgba(255, 255, 255, 0.08)),
    rgba(20, 22, 28, 0.42);
  border-color: rgba(255, 255, 255, 0.18);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.24),
    0 28px 64px -18px rgba(0, 0, 0, 0.75);
  --glass-ink: #f5f5f7;
}

:root[data-theme-mode="dark"] .pill {
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.2);
  color: #f5f5f7;
}

:root[data-theme-mode="dark"] .pill:hover {
  background: rgba(255, 255, 255, 0.22);
}

:root[data-theme-mode="dark"] .pill--accent {
  color: #0b0c0e;
}

:root[data-theme-mode="dark"] .countdown {
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.2);
}
</style>
