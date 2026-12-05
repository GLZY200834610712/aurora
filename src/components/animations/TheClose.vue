<script setup lang="ts">
import { gsap } from "gsap";
import { onMounted, onUnmounted, ref } from "vue";

const veil = ref<HTMLElement | null>(null);
const mark = ref<HTMLElement | null>(null);
const flash = ref<HTMLElement | null>(null);
const wipe = ref<HTMLElement | null>(null);
const timeline = gsap.timeline();

onMounted(() => {
  timeline
    .fromTo(veil.value, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, 0)
    .fromTo(
      mark.value,
      { opacity: 0, scale: 0.92, filter: "blur(10px)" },
      { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.34, ease: "back.out(1.6)" },
      0.08,
    )
    .to(
      mark.value,
      { scale: 0.06, opacity: 0, filter: "blur(6px)", duration: 0.3, ease: "power3.in" },
      0.56,
    )
    .fromTo(
      flash.value,
      { scale: 0.35, opacity: 0.85 },
      { scale: 2.4, opacity: 0, duration: 0.46, ease: "power2.out" },
      0.58,
    )
    .to(wipe.value, { opacity: 1, duration: 0.28, ease: "power1.in" }, 0.82);
});

onUnmounted(() => timeline.kill());
</script>

<template>
  <div class="exit">
    <div ref="veil" class="exit__veil" />
    <div class="exit__stage">
      <span ref="flash" class="exit__flash" aria-hidden="true" />
      <div ref="mark" class="exit__mark">
        <span class="exit__letter">A</span>
      </div>
    </div>
    <div ref="wipe" class="exit__wipe" />
  </div>
</template>

<style scoped>
.exit {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: transparent;
  font-family:
    -apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC",
    "Microsoft YaHei UI", system-ui, sans-serif;
}

/* 边缘先压暗，中心留出干净的收束点 */
.exit__veil {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 50% 50%,
    rgba(6, 8, 14, 0) 0%,
    rgba(6, 8, 14, 0.55) 42%,
    #05070c 82%
  );
  opacity: 0;
}

.exit__stage {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}

.exit__mark {
  position: relative;
  width: min(16vmin, 132px);
  aspect-ratio: 1;
  border-radius: 30%;
  display: grid;
  place-items: center;
  background: linear-gradient(158deg, #2a3f7a 0%, #0e6f84 55%, #17b3a4 100%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.4),
    0 26px 60px -24px rgba(20, 90, 190, 0.7);
  opacity: 0;
}

.exit__letter {
  font-size: min(8.6vmin, 72px);
  font-weight: 600;
  letter-spacing: -0.03em;
  color: #fff;
  text-shadow: 0 6px 18px rgba(4, 24, 40, 0.4);
}

/* 收束时炸开的一圈微光 */
.exit__flash {
  position: absolute;
  width: min(16vmin, 132px);
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid rgba(180, 235, 255, 0.75);
  box-shadow: 0 0 32px rgba(90, 180, 255, 0.55);
  opacity: 0;
}

.exit__wipe {
  position: absolute;
  inset: 0;
  background: #05070c;
  opacity: 0;
}
</style>
