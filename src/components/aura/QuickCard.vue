<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import Switch from "@/components/aura/ui/Switch.vue";
import { commands, type OptionsConfig } from "@/services/cmds";
import { useConfig } from "@/composables/useConfig";
import { boolean, optionalPositiveNumber } from "@/composables/useConfig/schemas";
import { label } from "@/labels";

const options = ref<OptionsConfig>();
const delay = ref("");
const saving = ref(false);

const { load, saveField } = useConfig(
  commands.options,
  (config) => {
    options.value = config;
    delay.value = String(config.switchingCd ?? "");
  },
  label("errQuickOptions"),
);

const delayNumber = computed(() => Number(delay.value || 0));

const commitDelay = async () => {
  saving.value = true;
  try {
    await saveField(commands.setOptions, "switchingCd", delay.value, optionalPositiveNumber);
  } finally {
    saving.value = false;
  }
};

const step = async (delta: number) => {
  const next = Math.max(0, Math.round((delayNumber.value + delta) * 10) / 10);
  delay.value = next === 0 ? "" : String(next);
  await commitDelay();
};

const setMute = (value: boolean) =>
  saveField(commands.setOptions, "muteWebview", value, boolean);

onMounted(load);
</script>

<template>
  <section class="card quick">
    <div class="card__head">
      <p class="card__title">{{ label("quickSettings") }}</p>
      <span class="card__sub">{{ label("quickApplied") }}</span>
    </div>

    <div class="quick__body">
      <div class="quick__row">
        <div class="quick__label">
          <p class="row__title">{{ label("switchingCd") }}</p>
          <p class="row__hint">{{ label("quickDelayHint") }}</p>
        </div>
        <div class="stepper">
          <button type="button" class="stepper__btn" :disabled="saving || delayNumber <= 0" @click="step(-0.5)">
            −
          </button>
          <input
            v-model="delay"
            class="stepper__value"
            inputmode="decimal"
            :disabled="saving"
            @change="commitDelay"
          />
          <button type="button" class="stepper__btn" :disabled="saving || delayNumber >= 10" @click="step(0.5)">
            +
          </button>
        </div>
      </div>

      <div class="quick__row">
        <div class="quick__label">
          <p class="row__title">{{ label("muteCourse") }}</p>
          <p class="row__hint">{{ label("quickMuteHint") }}</p>
        </div>
        <Switch
          :model-value="options?.muteWebview ?? false"
          @update:model-value="setMute"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.quick {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.quick__body {
  flex: 1;
  min-height: 0;
  padding: 2px 18px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
}

.quick__label {
  flex: 1;
  min-width: 0;
}

.quick__row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  border-radius: var(--a-radius-sm);
  background: var(--a-panel-2);
  border: 1px solid var(--a-hairline);
}

.stepper {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: var(--a-radius-xs);
  background: var(--a-track-2);
  border: 1px solid var(--a-hairline);
}

.stepper__btn {
  width: 24px;
  height: 24px;
  border-radius: var(--a-radius-2xs);
  font-size: 14px;
  line-height: 1;
  color: var(--a-ink-2);
  transition: background 0.18s var(--a-ease);
}

.stepper__btn:hover:not(:disabled) {
  background: var(--a-panel);
  color: var(--a-ink);
}

.stepper__btn:disabled {
  opacity: 0.35;
}

.stepper__value {
  width: 40px;
  height: 24px;
  border: 0;
  background: transparent;
  text-align: center;
  font-size: 12.5px;
  font-weight: 600;
  outline: none;
}

.quick__hint {
  margin-top: auto;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--a-ink-3);
}

.quick__actions {
  display: flex;
  gap: 8px;
}
</style>
