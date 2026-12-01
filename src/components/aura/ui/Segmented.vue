<script setup lang="ts">
import { computed, nextTick, ref } from "vue";

const props = defineProps<{
  items: string[];
  modelValue: number;
}>();
const emit = defineEmits<{ (event: "update:modelValue", value: number): void }>();

const width = computed(() => 100 / Math.max(props.items.length, 1));
const pillStyle = computed(() => ({
  width: `calc(${width.value}% - 6px)`,
  transform: `translateX(calc(${props.modelValue * 100}% + ${props.modelValue * 6}px))`,
}));

const buttons = ref<(HTMLButtonElement | null)[]>([]);
const keepButton = (index: number, element: unknown) => {
  buttons.value[index] = (element as HTMLButtonElement | null) ?? null;
};

const select = (index: number, focus: boolean) => {
  const total = props.items.length;
  if (total === 0) return;
  const next = ((index % total) + total) % total;
  emit("update:modelValue", next);
  if (focus) {
    void nextTick(() => buttons.value[next]?.focus());
  }
};

// iOS 分段控件的键盘语义：方向键在选项间移动，Home/End 跳到两端。
const onKeydown = (event: KeyboardEvent) => {
  switch (event.key) {
    case "ArrowRight":
    case "ArrowDown":
      event.preventDefault();
      select(props.modelValue + 1, true);
      break;
    case "ArrowLeft":
    case "ArrowUp":
      event.preventDefault();
      select(props.modelValue - 1, true);
      break;
    case "Home":
      event.preventDefault();
      select(0, true);
      break;
    case "End":
      event.preventDefault();
      select(props.items.length - 1, true);
      break;
    default:
      break;
  }
};
</script>

<template>
  <div class="segmented" role="tablist" @keydown="onKeydown">
    <span class="segmented__pill" :style="pillStyle" aria-hidden="true" />
    <button
      v-for="(item, index) in items"
      :key="item"
      :ref="(element) => keepButton(index, element)"
      type="button"
      role="tab"
      class="segmented__item"
      :class="{ 'is-active': modelValue === index }"
      :aria-selected="modelValue === index"
      :tabindex="modelValue === index ? 0 : -1"
      @click="emit('update:modelValue', index)"
    >
      {{ item }}
    </button>
  </div>
</template>
