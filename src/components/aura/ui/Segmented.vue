<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  items: string[];
  modelValue: number;
}>();
const emit = defineEmits<{
  (event: "select", payload: { index: number; rect: DOMRect }): void;
}>();

const width = computed(() => 100 / Math.max(props.items.length, 1));
const pillStyle = computed(() => ({
  width: `calc(${width.value}% - 6px)`,
  transform: `translateX(calc(${props.modelValue * 100}% + ${props.modelValue * 6}px))`,
}));

const pick = (index: number, event: MouseEvent) => {
  const element = event.currentTarget as HTMLElement | null;
  if (!element) return;
  emit("select", { index, rect: element.getBoundingClientRect() });
};
</script>

<template>
  <div class="segmented" role="tablist">
    <span class="segmented__pill" :style="pillStyle" aria-hidden="true" />
    <button
      v-for="(item, index) in items"
      :key="item"
      type="button"
      role="tab"
      class="segmented__item"
      :class="{ 'is-active': modelValue === index }"
      :aria-selected="modelValue === index"
      @click="pick(index, $event)"
    >
      {{ item }}
    </button>
  </div>
</template>
