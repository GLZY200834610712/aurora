<script setup lang="ts">
import { ref } from "vue";
import type { AuroraView } from "./types";

const props = defineProps<{ modelValue: AuroraView }>();
const emit = defineEmits<{
  (event: "select", payload: { index: number; rect: DOMRect; prevRect: DOMRect | null }): void;
}>();

const buttons = ref<HTMLButtonElement[]>([]);

const items: { key: AuroraView; label: string; path: string }[] = [
  {
    key: "course",
    label: "课程",
    path: "M4 6.5A2.5 2.5 0 0 1 6.5 4H11v16H6.5A2.5 2.5 0 0 1 4 17.5v-11Zm12.5-2.5H20v16h-3.5",
  },
  {
    key: "settings",
    label: "配置",
    path: "M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Zm7.4-3.2c0-.5-.05-1-.14-1.46l2-1.55-1.9-3.3-2.36.95a7.4 7.4 0 0 0-2.53-1.47L14.1 2h-4.2l-.37 2.5a7.4 7.4 0 0 0-2.53 1.47l-2.36-.95-1.9 3.3 2 1.55a7.6 7.6 0 0 0 0 2.92l-2 1.55 1.9 3.3 2.36-.95a7.4 7.4 0 0 0 2.53 1.47L9.9 22h4.2l.37-2.5a7.4 7.4 0 0 0 2.53-1.47l2.36.95 1.9-3.3-2-1.55c.09-.47.14-.95.14-1.46Z",
  },
  {
    key: "guide",
    label: "指南",
    path: "M5 4.5h9.5A2.5 2.5 0 0 1 17 7v13H7.5A2.5 2.5 0 0 1 5 17.5v-13Zm12 0H19v15.5h-2",
  },
];

const pick = (index: number) => {
  const previous = items.findIndex((item) => item.key === props.modelValue);
  emit("select", {
    index,
    rect: buttons.value[index]?.getBoundingClientRect() ?? new DOMRect(),
    prevRect:
      previous >= 0
        ? (buttons.value[previous]?.getBoundingClientRect() ?? null)
        : null,
  });
};
</script>

<template>
  <nav class="rail" aria-label="主导航">
    <button
      v-for="(item, index) in items"
      :key="item.key"
      :ref="(element) => { if (element) buttons[index] = element as HTMLButtonElement }"
      type="button"
      class="rail__item"
      :class="{ 'is-active': modelValue === item.key }"
      :aria-current="modelValue === item.key ? 'page' : undefined"
      @click="pick(index)"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
        <path :d="item.path" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span>{{ item.label }}</span>
    </button>
    <div class="rail__spacer" />
  </nav>
</template>
