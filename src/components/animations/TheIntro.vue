<script setup lang="ts">
import { gsap } from "gsap";
import { onMounted, onUnmounted, ref } from "vue";
import { commands } from "@/services/cmds";

const emit = defineEmits<{ finished: [] }>();

const root = ref<HTMLElement | null>(null);
const stage = ref<HTMLElement | null>(null);
const mark = ref<HTMLElement | null>(null);
const sweep = ref<HTMLElement | null>(null);
const wordmark = ref<HTMLElement | null>(null);
const timeline = gsap.timeline();


onMounted(async () => {
  timeline
    .fromTo(
      mark.value,
      { scale: 0.84, opacity: 0, filter: "blur(18px)" },
      {
        scale: 1,
        opacity: 1,
        filter: "blur(0px)",
        duration: 1.0,
        ease: "elastic.out(1, 0.62)",
      },
      0,
    )
    .fromTo(
      sweep.value,
      { xPercent: -160, opacity: 0 },
      { xPercent: 260, opacity: 1, duration: 0.95, ease: "power2.inOut" },
      0.32,
    )
    .fromTo(
      wordmark.value,
      { clipPath: "inset(0 0 100% 0)", y: 18, opacity: 0 },
      {
        clipPath: "inset(0 0 -8% 0)",
        y: 0,
        opacity: 1,
        duration: 0.95,
        ease: "expo.out",
      },
      0.32,
    );

  await timeline.then(() => commands.showContent());
  await new Promise((resolve) => globalThis.setTimeout(resolve, 620));

  await gsap
    .timeline({ onComplete: () => emit("finished") })
    .to(stage.value, {
      y: -14,
      scale: 1.03,
      opacity: 0,
      filter: "blur(8px)",
      duration: 0.55,
      ease: "power2.in",
    })
    .to(root.value, { opacity: 0, duration: 0.45, ease: "power1.out" }, ">-0.2");
});

onUnmounted(() => timeline.kill());
</script>

<template>
  <div ref="root" class="intro">
    <div class="intro__aurora" aria-hidden="true">
      <span class="blob blob--a" />
      <span class="blob blob--b" />
      <span class="blob blob--c" />
    </div>

    <div ref="stage" class="stage">
      <div class="mark-wrap">
        <span class="mark-glow" aria-hidden="true" />
        <div ref="mark" class="mark">
        <span ref="sweep" class="mark__sweep" aria-hidden="true" />
          <span class="mark__letter">A</span>
        </div>
      </div>

      <h1 ref="wordmark" class="wordmark">Aurora</h1>
    </div>
  </div>
</template>

<style scoped>
.intro {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  color: #fff;
  background: #05070c;
  font-family:
    -apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC",
    "Microsoft YaHei UI", system-ui, sans-serif;
}

.intro__aurora {
  position: absolute;
  inset: 0;
  overflow: hidden;
  filter: blur(90px) saturate(130%);
  opacity: 0.85;
}

.blob {
  position: absolute;
  border-radius: 50%;
  mix-blend-mode: screen;
}

.blob--a {
  width: 68vmax;
  height: 68vmax;
  left: -22vmax;
  top: -30vmax;
  background: radial-gradient(circle, #2f62ff 0%, transparent 62%);
  animation: drift-a 14s ease-in-out infinite alternate;
}

.blob--b {
  width: 56vmax;
  height: 56vmax;
  right: -18vmax;
  bottom: -24vmax;
  background: radial-gradient(circle, #17c9c0 0%, transparent 64%);
  animation: drift-b 18s ease-in-out infinite alternate;
}

.blob--c {
  width: 42vmax;
  height: 42vmax;
  left: 30%;
  top: 46%;
  background: radial-gradient(circle, #6f4bff 0%, transparent 66%);
  opacity: 0.55;
  animation: drift-c 22s ease-in-out infinite alternate;
}

@keyframes drift-a {
  from {
    transform: translate3d(0, 0, 0) scale(1);
  }
  to {
    transform: translate3d(6vmax, 5vmax, 0) scale(1.12);
  }
}

@keyframes drift-b {
  from {
    transform: translate3d(0, 0, 0) scale(1.06);
  }
  to {
    transform: translate3d(-5vmax, -4vmax, 0) scale(1);
  }
}

@keyframes drift-c {
  from {
    transform: translate3d(-3vmax, 2vmax, 0) scale(0.94);
  }
  to {
    transform: translate3d(4vmax, -3vmax, 0) scale(1.08);
  }
}

.stage {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(18px, 2.4vmin, 30px);
}

.mark-wrap {
  position: relative;
  display: grid;
  place-items: center;
}

.mark-glow {
  position: absolute;
  width: 150%;
  height: 150%;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    color-mix(in srgb, #3d7bff 55%, transparent) 0%,
    transparent 62%
  );
  filter: blur(38px);
  opacity: 0.55;
  pointer-events: none;
}

.mark {
  position: relative;
  width: min(21vmin, 176px);
  aspect-ratio: 1;
  border-radius: 30%;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: linear-gradient(158deg, #2a3f7a 0%, #0e6f84 55%, #17b3a4 100%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.45),
    inset 0 -18px 34px rgba(0, 24, 40, 0.45),
    0 30px 70px -26px rgba(20, 90, 190, 0.75),
    0 2px 10px rgba(0, 0, 0, 0.35);
}

.mark__letter {
  font-family: "Lucida Calligraphy", "Segoe Script", cursive;
  font-size: min(13vmin, 108px);
  line-height: 1;
  color: #fff;
  text-shadow: 0 8px 22px rgba(4, 24, 40, 0.45);
}

.mark__sweep {
  position: absolute;
  top: -20%;
  left: -30%;
  width: 55%;
  height: 140%;
  background: linear-gradient(
    105deg,
    transparent 0%,
    rgba(255, 255, 255, 0.55) 45%,
    rgba(255, 255, 255, 0.9) 52%,
    transparent 100%
  );
  transform: skewX(-14deg);
  filter: blur(6px);
  opacity: 0;
  pointer-events: none;
}

.wordmark {
  margin: 4px 0 0;
  font-family: "Lucida Calligraphy", "Segoe Script", cursive;
  font-size: min(8vmin, 58px);
  line-height: 1.2;
  will-change: clip-path, transform, opacity;
}
</style>
