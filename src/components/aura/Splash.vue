<script setup lang="ts">
import { gsap } from "gsap";
import { onMounted, onUnmounted, ref } from "vue";

const emit = defineEmits<{ done: [] }>();

const root = ref<HTMLElement | null>(null);
const mark = ref<HTMLElement | null>(null);
const wordmark = ref<HTMLElement | null>(null);
const tagline = ref<HTMLElement | null>(null);
const timeline = gsap.timeline();

onMounted(async () => {
  await timeline
    .fromTo(
      mark.value,
      { scale: 0.8, opacity: 0, filter: "blur(16px)" },
      {
        scale: 1,
        opacity: 1,
        filter: "blur(0px)",
        duration: 1.05,
        ease: "elastic.out(1, 0.7)",
      },
      0,
    )
    .fromTo(
      wordmark.value,
      { y: 20, opacity: 0, letterSpacing: "0.36em" },
      { y: 0, opacity: 1, letterSpacing: "0.02em", duration: 0.95, ease: "power3.out" },
      0.18,
    )
    .fromTo(
      tagline.value,
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.75, ease: "power2.out" },
      0.44,
    )
    .to({}, { duration: 0.55 });

  await timeline
    .to([mark.value, wordmark.value, tagline.value], {
      opacity: 0,
      y: -10,
      filter: "blur(8px)",
      duration: 0.5,
      ease: "power2.in",
      stagger: 0.05,
    })
    .to(root.value, { opacity: 0, duration: 0.5, ease: "power1.out" }, ">-0.18");

  emit("done");
});

onUnmounted(() => timeline.kill());
</script>

<template>
  <div ref="root" class="splash">
    <div class="splash__glow splash__glow--a" aria-hidden="true" />
    <div class="splash__glow splash__glow--b" aria-hidden="true" />

    <div class="splash__stage">
      <div ref="mark" class="mark">
        <span class="mark__letter">A</span>
        <span class="mark__sheen" aria-hidden="true" />
      </div>
      <h1 ref="wordmark" class="wordmark">Aurora</h1>
      <p ref="tagline" class="tagline">安静地陪你把课刷完</p>
    </div>
  </div>
</template>

<style scoped>
.splash {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: grid;
  place-items: center;
  overflow: hidden;
  background:
    radial-gradient(120% 90% at 18% 0%, rgba(88, 138, 255, 0.4), transparent 58%),
    radial-gradient(100% 80% at 92% 100%, rgba(64, 208, 214, 0.34), transparent 60%),
    #080a0f;
}

.splash__stage {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
}

.mark {
  position: relative;
  width: min(21vmin, 170px);
  aspect-ratio: 1;
  border-radius: 30%;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: linear-gradient(160deg, #5b8cff 0%, #3fd0d6 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.6),
    inset 0 -12px 28px rgba(0, 40, 90, 0.35),
    0 34px 80px -22px rgba(20, 80, 200, 0.7);
}

.mark__letter {
  font-size: min(11.5vmin, 94px);
  font-weight: 700;
  letter-spacing: -0.04em;
  color: #fff;
  text-shadow: 0 8px 20px rgba(10, 40, 90, 0.35);
}

.mark__sheen {
  position: absolute;
  inset: -45% -12% auto;
  height: 95%;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.55), transparent);
  transform: rotate(-8deg);
  filter: blur(10px);
  opacity: 0.75;
}

.wordmark {
  margin: 0;
  font-size: min(6.4vmin, 46px);
  font-weight: 650;
  letter-spacing: 0.02em;
  color: #fff;
}

.tagline {
  margin: 0;
  font-size: min(2.1vmin, 13px);
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.5);
}

.splash__glow {
  position: absolute;
  width: 62vmax;
  height: 62vmax;
  border-radius: 50%;
  filter: blur(100px);
  opacity: 0.5;
}

.splash__glow--a {
  background: #3466ff;
  top: -32vmax;
  left: -20vmax;
}

.splash__glow--b {
  background: #1fc6c6;
  bottom: -36vmax;
  right: -22vmax;
  opacity: 0.42;
}
</style>
