<script setup lang="ts">
import type { AuroraView } from "./types";
import { label } from "@/labels";

defineProps<{ modelValue: AuroraView }>();
const emit = defineEmits<{ (event: "update:modelValue", value: AuroraView): void }>();

const items: { key: AuroraView; labelKey: "railCourse" | "railSettings" | "railGuide"; path: string }[] = [
  {
    key: "course",
    labelKey: "railCourse",
    path: "M4 6.5A2.5 2.5 0 0 1 6.5 4H11v16H6.5A2.5 2.5 0 0 1 4 17.5v-11Zm12.5-2.5H20v16h-3.5",
  },
  {
    key: "settings",
    labelKey: "railSettings",
    path: "M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Zm7.4-3.2c0-.5-.05-1-.14-1.46l2-1.55-1.9-3.3-2.36.95a7.4 7.4 0 0 0-2.53-1.47L14.1 2h-4.2l-.37 2.5a7.4 7.4 0 0 0-2.53 1.47l-2.36-.95-1.9 3.3 2 1.55a7.6 7.6 0 0 0 0 2.92l-2 1.55 1.9 3.3 2.36-.95a7.4 7.4 0 0 0 2.53 1.47L9.9 22h4.2l.37-2.5a7.4 7.4 0 0 0 2.53-1.47l2.36.95 1.9-3.3-2-1.55c.09-.47.14-.95.14-1.46Z",
  },
  {
    key: "guide",
    labelKey: "railGuide",
    path: "M5 4.5h9.5A2.5 2.5 0 0 1 17 7v13H7.5A2.5 2.5 0 0 1 5 17.5v-13Zm12 0H19v15.5h-2",
  },
];
</script>

<template>
  <nav class="rail" :aria-label="label('mainNavigation')">
    <button
      v-for="item in items"
      :key="item.key"
      type="button"
      class="rail__item"
      :class="{ 'is-active': modelValue === item.key }"
      :aria-current="modelValue === item.key ? 'page' : undefined"
      @click="emit('update:modelValue', item.key)"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
        <path :d="item.path" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span>{{ label(item.labelKey) }}</span>
    </button>
    <div class="rail__spacer" />
  </nav>
</template>
