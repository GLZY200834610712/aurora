<script setup lang="ts">
import TheMaskManager from "@/TheMaskManager.vue";
</script>

<template>
  <!-- 超星侧的小遮罩只承载确认框，不参与开屏动画。 -->
  <TheMaskManager :intro="false" />
</template>
