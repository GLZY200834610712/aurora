<script setup lang="ts">
import { gsap } from "gsap";
import { onMounted, onUnmounted, ref } from "vue";

const root = ref<HTMLElement | null>(null);
let tween: gsap.core.Tween | null = null;

onMounted(() => {
  if (!root.value) return;
  tween = gsap.to(root.value, {
    opacity: 1,
    duration: 0.55,
    ease: "power2.out",
  });
});

onUnmounted(() => tween?.kill());
</script>

<template>
  <div ref="root" class="veil">
    <span class="veil__sheen" aria-hidden="true" />
  </div>
</template>

<style scoped>
.veil {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(120% 90% at 50% 20%, rgba(30, 40, 60, 0.6), transparent 70%),
    #06070a;
  opacity: 0;
  backdrop-filter: blur(18px);
}

.veil__sheen {
  position: absolute;
  inset: 0;
  background: radial-gradient(60% 40% at 50% 0%, rgba(255, 255, 255, 0.08), transparent 70%);
  pointer-events: none;
}
</style>
