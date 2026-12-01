<script setup lang="ts">
import { gsap } from "gsap";
import { onMounted, onUnmounted, ref } from "vue";
import { commands } from "@/services/cmds";

const emit = defineEmits<{ finished: [] }>();

const root = ref<HTMLElement | null>(null);
const mark = ref<HTMLElement | null>(null);
const wordmark = ref<HTMLElement | null>(null);
const tagline = ref<HTMLElement | null>(null);
const timeline = gsap.timeline();

onMounted(async () => {
  await timeline
    .fromTo(
      mark.value,
      { scale: 0.82, opacity: 0, filter: "blur(14px)" },
      {
        scale: 1,
        opacity: 1,
        filter: "blur(0px)",
        duration: 1.1,
        ease: "elastic.out(1, 0.72)",
      },
      0,
    )
    .fromTo(
      wordmark.value,
      { y: 18, opacity: 0, letterSpacing: "0.4em" },
      {
        y: 0,
        opacity: 1,
        letterSpacing: "0.02em",
        duration: 1,
        ease: "power3.out",
      },
      0.22,
    )
    .fromTo(
      tagline.value,
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: "power2.out" },
      0.5,
    )
    .then(() => commands.showContent());

  await timeline
    .to([mark.value, wordmark.value, tagline.value], {
      opacity: 0,
      y: -8,
      filter: "blur(6px)",
      duration: 0.5,
      ease: "power2.in",
      stagger: 0.04,
    })
    .to(root.value, { opacity: 0, duration: 0.55, ease: "power1.out" }, ">-0.15")
    .then(() => emit("finished"));
});

onUnmounted(() => timeline.kill());
</script>

<template>
  <div ref="root" class="intro">
    <div class="intro__stage">
      <div ref="mark" class="mark">
        <span class="mark__letter">A</span>
        <span class="mark__sheen" aria-hidden="true" />
      </div>
      <h1 ref="wordmark" class="wordmark">Aurora</h1>
      <p ref="tagline" class="tagline">安静地陪你把课刷完</p>
    </div>
    <div class="intro__glow intro__glow--a" aria-hidden="true" />
    <div class="intro__glow intro__glow--b" aria-hidden="true" />
  </div>
</template>

<style scoped>
.intro {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  font-family:
    -apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC",
    "Microsoft YaHei UI", system-ui, sans-serif;
  background:
    radial-gradient(120% 90% at 20% 0%, rgba(90, 140, 255, 0.35), transparent 60%),
    radial-gradient(100% 80% at 90% 100%, rgba(64, 210, 214, 0.32), transparent 62%),
    #0b0d12;
  color: #fff;
}

.intro__stage {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.mark {
  position: relative;
  width: min(22vmin, 168px);
  aspect-ratio: 1;
  border-radius: 30%;
  display: grid;
  place-items: center;
  background: linear-gradient(160deg, #5b8cff 0%, #3fd0d6 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.6),
    inset 0 -10px 24px rgba(0, 40, 90, 0.35),
    0 30px 70px -20px rgba(20, 80, 200, 0.65);
  overflow: hidden;
}

.mark__letter {
  font-size: min(12vmin, 92px);
  font-weight: 700;
  letter-spacing: -0.04em;
  color: #fff;
  text-shadow: 0 6px 18px rgba(10, 40, 90, 0.35);
}

.mark__sheen {
  position: absolute;
  inset: -40% -10% auto;
  height: 90%;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.55), transparent);
  transform: rotate(-8deg);
  filter: blur(10px);
  opacity: 0.7;
}

.wordmark {
  margin: 0;
  font-size: min(7vmin, 46px);
  font-weight: 650;
  letter-spacing: 0.02em;
}

.tagline {
  margin: 0;
  font-size: min(2.4vmin, 15px);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.55);
}

.intro__glow {
  position: absolute;
  width: 60vmax;
  height: 60vmax;
  border-radius: 50%;
  filter: blur(90px);
  opacity: 0.5;
}

.intro__glow--a {
  background: #3568ff;
  top: -30vmax;
  left: -18vmax;
}

.intro__glow--b {
  background: #23c8c8;
  bottom: -34vmax;
  right: -20vmax;
  opacity: 0.4;
}
</style>
