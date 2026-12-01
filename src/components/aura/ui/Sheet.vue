<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import { label } from "@/labels";

const props = defineProps<{
  open: boolean;
  title: string;
  placeholder?: string;
  confirmLabel?: string;
  initial?: string;
}>();
const emit = defineEmits<{
  (event: "close"): void;
  (event: "confirm", value: string): void;
}>();

const value = ref(props.initial ?? "");
const input = ref<HTMLInputElement | null>(null);

// 对话框实例常驻（open 只切 v-if 内部节点），所以每次打开都要重读 initial：
// 改名场景的初值是当前名字，新增场景是空串。
watch(
  () => [props.open, props.initial] as const,
  ([open, initial]) => {
    if (!open) return;
    value.value = initial ?? "";
    void nextTick(() => input.value?.focus());
  },
  { immediate: true },
);

const confirm = () => {
  const trimmed = value.value.trim();
  if (!trimmed) return;
  emit("confirm", trimmed);
};
</script>

<template>
  <Transition name="sheet">
    <div v-if="open" class="sheet-backdrop" @click.self="emit('close')">
      <div class="sheet" role="dialog" aria-modal="true">
        <p class="h2">{{ title }}</p>
        <input
          ref="input"
          v-model="value"
          class="field__input"
          :placeholder="placeholder"
          @keydown.enter="confirm"
          @keydown.esc="emit('close')"
        />
        <div class="sheet__actions">
          <button type="button" class="btn btn--sm" @click="emit('close')">{{ label("cancel") }}</button>
          <button type="button" class="btn btn--sm btn--primary" @click="confirm">
            {{ confirmLabel ?? label("dialogConfirm") }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.sheet-backdrop {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: grid;
  place-items: center;
  background: var(--a-backdrop);
  backdrop-filter: blur(6px);
}

.sheet {
  width: 340px;
  padding: 20px;
  border-radius: var(--a-radius-lg);
  background: var(--a-panel-solid);
  border: 1px solid var(--a-hairline);
  box-shadow: var(--a-elevation);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sheet__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 0.22s var(--a-ease);
}

.sheet-enter-active .sheet,
.sheet-leave-active .sheet {
  transition: transform 0.3s var(--a-spring);
}

.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}

.sheet-enter-from .sheet,
.sheet-leave-to .sheet {
  transform: scale(0.94) translateY(6px);
}
</style>
