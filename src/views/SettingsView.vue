<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import Segmented from "@/components/aura/ui/Segmented.vue";
import Switch from "@/components/aura/ui/Switch.vue";
import Sheet from "@/components/aura/ui/Sheet.vue";
import { commands, type GeneralConfig, type OptionsConfig } from "@/services/cmds";
import { useConfig } from "@/composables/useConfig";
import { boolean, nonZeroU32, optionalPositiveNumber } from "@/composables/useConfig/schemas";
import { useLLMProviders } from "@/composables/useLLMProviders";
import { label, labelLanguage, loadLabelLanguage, setLabelLanguage, themeLabel } from "@/labels";
import { activeTheme, setTheme, themeNames, themes } from "@/theme";
import type { ThemeName } from "@/theme";
import { showError } from "@/services/errors";
import { checkForUpdates } from "@/services/updater";
import appConfig from "../../src-tauri/tauri.conf.json";
import { label as t } from "@/labels";

const tabs = computed(() => [t("tabApi"), t("tabCourse"), t("tabTheme"), t("tabGeneral")]);
const tab = ref(0);
const stageRef = ref<HTMLElement | null>(null);

/**
 * 切换分段：旧面板缩成一点飞回被点击的按钮，新面板再从按钮处展开。
 * 用 Web Animations 而不是 CSS 过渡，才能拿到按钮与面板的相对位置。
 */
const onSelect = ({
  index,
  rect,
  prevRect,
}: {
  index: number;
  rect: DOMRect;
  prevRect: DOMRect | null;
}) => {
  const from = tab.value;
  if (index === from) return;
  const stage = stageRef.value;
  tab.value = index;
  if (!stage) return;

  const panels = Array.from(stage.querySelectorAll<HTMLElement>(".tab-panel"));
  const out = panels[from];
  const incoming = panels[index];
  if (!out || !incoming) return;

  const box = stage.getBoundingClientRect();
  const rel = (target: DOMRect) => ({
    x: target.left + target.width / 2 - (box.left + box.width / 2),
    y: target.top + target.height / 2 - (box.top + box.height / 2),
  });
  // 旧内容飞回它自己的按钮，新内容从被点击的按钮里长出来。
  const home = rel(prevRect ?? rect);
  const origin = rel(rect);

  out.style.visibility = "visible";
  out.style.pointerEvents = "none";
  const collapse = out.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: `translate(${home.x}px, ${home.y}px) scale(0.08)`, opacity: 0 },
    ],
    { duration: 220, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
  );
  collapse.onfinish = () => {
    out.style.visibility = "";
    out.style.pointerEvents = "";
    out.getAnimations().forEach((animation) => animation.cancel());
  };

  incoming.animate(
    [
      { transform: `translate(${origin.x}px, ${origin.y}px) scale(0.1)`, opacity: 0 },
      { transform: "none", opacity: 1 },
    ],
    {
      duration: 460,
      delay: 60,
      easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      fill: "both",
    },
  );

  const puff = document.createElement("span");
  puff.className = "tab-puff";
  puff.style.setProperty("--x", `${origin.x}px`);
  puff.style.setProperty("--y", `${origin.y}px`);
  stage.appendChild(puff);
  puff.animate(
    [
      { transform: `translate(${origin.x}px, ${origin.y}px) scale(0.25)`, opacity: 0.5 },
      { transform: `translate(${origin.x}px, ${origin.y}px) scale(1.7)`, opacity: 0 },
    ],
    { duration: 520, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
  ).onfinish = () => puff.remove();
};

/* ------------------------------------------------------------- 模型 */

const {
  providers,
  selectedProviderIndex,
  selectedProvider,
  selectProvider,
  addProvider,
  renameProvider,
  deleteProvider,
  selectModel,
  addModel,
  renameModel,
  deleteModel,
  saveSelectedProvider,
  saveApiKey,
} = useLLMProviders();

const endpoint = computed({
  get: () => selectedProvider.value?.baseUrl ?? "",
  set: (value: string) => {
    if (selectedProvider.value) selectedProvider.value.baseUrl = value;
  },
});

const apiKey = computed({
  get: () => selectedProvider.value?.apiKey ?? "",
  set: (value: string) => {
    if (selectedProvider.value) selectedProvider.value.apiKey = value || null;
  },
});

const testing = ref(false);
const testConnection = async () => {
  testing.value = true;
  try {
    await commands.healthy();
    await commands.confirm(label("connectionSuccess"), null);
  } catch (cause) {
    await showError(label("connectionFailed"), cause);
  } finally {
    testing.value = false;
  }
};

type SheetMode = "provider-create" | "provider-rename" | "model-create" | "model-rename";
const sheet = ref<SheetMode | null>(null);

const sheetTitle = computed(() => {
  switch (sheet.value) {
    case "provider-create":
      return t("sheetProviderCreate");
    case "provider-rename":
      return t("sheetProviderRename");
    case "model-create":
      return t("sheetModelCreate");
    case "model-rename":
      return t("sheetModelRename");
    default:
      return "";
  }
});

const sheetInitial = computed(() => {
  if (sheet.value === "provider-rename") return selectedProvider.value?.name ?? "";
  if (sheet.value === "model-rename")
    return selectedProvider.value?.models[selectedProvider.value.chosenModel ?? 0] ?? "";
  return "";
});

const sheetPlaceholder = computed(() =>
  sheet.value?.startsWith("provider") ? t("sheetProviderPlaceholder") : t("sheetModelPlaceholder"),
);

const onSheetConfirm = async (value: string) => {
  const mode = sheet.value;
  sheet.value = null;
  if (!mode) return;
  if (mode === "provider-create") await addProvider(value);
  if (mode === "provider-rename") await renameProvider(selectedProviderIndex.value, value);
  if (mode === "model-create") await addModel(value);
  if (mode === "model-rename")
    await renameModel(selectedProvider.value?.chosenModel ?? 0, value);
};

/* ------------------------------------------------------------- 课程 */

const options = ref<OptionsConfig>();
const lockSpeed = ref("");
const switchingCd = ref("");
const { load: loadOptions, saveField } = useConfig(
  commands.options,
  (config) => {
    options.value = config;
    lockSpeed.value = String(config.lockSpeed ?? "");
    switchingCd.value = String(config.switchingCd ?? "");
  },
  t("errCourseOptions"),
);

/* ------------------------------------------------------------- 主题 */

const { save } = useConfig(commands.currentTheme, setTheme, t("errThemeSave"));
const pickTheme = (name: ThemeName) => save(() => commands.setTheme(name));
const themePreview = (name: ThemeName) => ({
  background: `linear-gradient(135deg, ${themes[name].surface} 0%, ${themes[name].surfaceLight} 100%)`,
  color: themes[name].brand,
});

/* ------------------------------------------------------------- 通用 */

const generalConfig = ref<GeneralConfig>();
const concurrency = ref("");
const batchSize = ref("");
const { load: loadGeneral, saveField: saveGeneralField } = useConfig(
  loadLabelLanguage,
  (general) => {
    generalConfig.value = general;
    concurrency.value = String(general.concurrency ?? 10);
    batchSize.value = String(general.batchSize ?? 5);
  },
  t("errGeneralOptions"),
);

const version = appConfig.version;
const languages = ["en", "zh"] as const;
const languageIndex = computed(() => languages.indexOf(labelLanguage.value));
const selectLanguage = async (index: number) => {
  try {
    await setLabelLanguage(languages[index]);
  } catch (error) {
    await showError(t("errLanguageSwitch"), error);
  }
};

onMounted(async () => {
  await Promise.all([loadOptions(), loadGeneral()]);
});
</script>

<template>
  <div class="settings">
    <div class="settings__head">
      <h2 class="h2">{{ t("configuration") }}</h2>
      <Segmented :model-value="tab" :items="tabs" @select="onSelect" />
    </div>

    <div class="card settings__card">
      <div ref="stageRef" class="tab-stage">
        <!-- 模型 -->
        <div class="form tab-panel scroll" :class="{ 'is-active': tab === 0 }">
          <div class="rows">
            <div class="row">
              <div class="row__main">
                <p class="row__title">{{ t("provider") }}</p>
                <p class="row__hint">{{ t("providerHint") }}</p>
              </div>
              <div class="row__control">
                <select
                  class="field__select row__select"
                  :value="selectedProviderIndex"
                  @change="selectProvider(Number(($event.target as HTMLSelectElement).value))"
                >
                  <option v-for="(provider, index) in providers" :key="provider.name" :value="index">
                    {{ provider.name }}
                  </option>
                </select>
                <button type="button" class="btn btn--sm" @click="sheet = 'provider-create'">{{ t("create") }}</button>
                <button
                  type="button"
                  class="btn btn--sm"
                  :disabled="!selectedProvider?.isCustom"
                  @click="sheet = 'provider-rename'"
                >
                  {{ t("rename") }}
                </button>
                <button
                  type="button"
                  class="btn btn--sm"
                  :disabled="!selectedProvider?.isCustom"
                  @click="deleteProvider(selectedProviderIndex)"
                >
                  {{ t("remove") }}
                </button>
              </div>
            </div>

            <div class="row">
              <div class="row__main">
                <p class="row__title">{{ t("model") }}</p>
                <p class="row__hint">{{ t("modelHint") }}</p>
              </div>
              <div class="row__control">
                <select
                  class="field__select row__select"
                  :value="selectedProvider?.chosenModel ?? 0"
                  @change="selectModel(Number(($event.target as HTMLSelectElement).value))"
                >
                  <option
                    v-for="(model, index) in selectedProvider?.models ?? []"
                    :key="model"
                    :value="index"
                  >
                    {{ model }}
                  </option>
                </select>
                <button
                  type="button"
                  class="btn btn--sm"
                  :disabled="!selectedProvider?.isCustom"
                  @click="sheet = 'model-create'"
                >
                  {{ t("create") }}
                </button>
                <button
                  type="button"
                  class="btn btn--sm"
                  :disabled="!selectedProvider?.isCustom"
                  @click="sheet = 'model-rename'"
                >
                  {{ t("rename") }}
                </button>
                <button
                  type="button"
                  class="btn btn--sm"
                  :disabled="!selectedProvider?.isCustom"
                  @click="deleteModel(selectedProvider?.chosenModel ?? 0)"
                >
                  {{ t("remove") }}
                </button>
              </div>
            </div>
          </div>

          <div class="field">
            <span class="field__label">{{ t("endpoint") }}</span>
            <input
              v-model="endpoint"
              class="field__input"
              :disabled="!selectedProvider?.isCustom"
              placeholder="https://api.example.com/v1/chat/completions"
              @change="saveSelectedProvider"
            />
            <span class="field__hint">{{ t("endpointHint") }}</span>
          </div>

          <div class="field">
            <span class="field__label">{{ t("apiKey") }}</span>
            <input
              v-model="apiKey"
              type="password"
              class="field__input"
              :disabled="!selectedProvider"
              placeholder="sk-..."
              @change="saveApiKey(apiKey)"
            />
            <span class="field__hint">{{ t("apiKeyHint") }}</span>
          </div>

          <button type="button" class="btn btn--primary settings__test" :disabled="testing || !selectedProvider" @click="testConnection">
            {{ testing ? t("testing") : t("testConnection") }}
          </button>
        </div>

        <!-- 课程 -->
        <div class="form tab-panel scroll" :class="{ 'is-active': tab === 1 }">
          <div class="rows">
            <div class="row">
              <div class="row__main">
                <p class="row__title">{{ t("muteCourse") }}</p>
                <p class="row__hint">{{ t("muteHint") }}</p>
              </div>
              <Switch
                :model-value="options?.muteWebview ?? false"
                @update:model-value="saveField(commands.setOptions, 'muteWebview', $event, boolean)"
              />
            </div>
            <div class="row">
              <div class="row__main">
                <p class="row__title">{{ t("quizReview") }}</p>
                <p class="row__hint">{{ t("quizReviewHint") }}</p>
              </div>
              <Switch
                :model-value="options?.quizReview ?? false"
                @update:model-value="saveField(commands.setOptions, 'quizReview', $event, boolean)"
              />
            </div>
          </div>

          <div class="field">
            <span class="field__label">{{ t("lockPlayspeed") }}</span>
            <input
              v-model="lockSpeed"
              class="field__input"
              inputmode="decimal"
              :placeholder="t('lockSpeedPlaceholder')"
              @change="saveField(commands.setOptions, 'lockSpeed', lockSpeed, optionalPositiveNumber)"
            />
            <span class="field__hint">{{ t("lockSpeedHint") }}</span>
          </div>

          <div class="field">
            <span class="field__label">{{ t("switchingCd") }}</span>
            <input
              v-model="switchingCd"
              class="field__input"
              inputmode="decimal"
              :placeholder="t('switchingCdPlaceholder')"
              @change="saveField(commands.setOptions, 'switchingCd', switchingCd, optionalPositiveNumber)"
            />
            <span class="field__hint">{{ t("switchingCdHint") }}</span>
          </div>
        </div>

        <!-- 主题 -->
        <div class="themes tab-panel scroll" :class="{ 'is-active': tab === 2 }">
          <button
            v-for="name in themeNames"
            :key="name"
            type="button"
            class="theme"
            :class="{ 'is-active': activeTheme === name }"
            :style="themePreview(name)"
            @click="pickTheme(name)"
          >
            <span class="theme__dot" />
            <span class="theme__name">{{ themeLabel(name) }}</span>
          </button>
        </div>

        <!-- 通用 -->
        <div class="form tab-panel scroll" :class="{ 'is-active': tab === 3 }">
          <div class="rows">
            <div class="row">
              <div class="row__main">
                <p class="row__title">{{ t("labelLanguage") }}</p>
                <p class="row__hint">{{ t("languageDescription") }}</p>
              </div>
              <select
                class="field__select row__select"
                :value="languageIndex"
                @change="selectLanguage(Number(($event.target as HTMLSelectElement).value))"
              >
                <option :value="0">English</option>
                <option :value="1">中文</option>
              </select>
            </div>
            <div class="row">
              <div class="row__main">
                <p class="row__title">{{ t("oldHome") }}</p>
                <p class="row__hint">{{ t("oldHomeHint") }}</p>
              </div>
              <Switch
                :model-value="generalConfig?.oldHome ?? false"
                @update:model-value="saveGeneralField(commands.setGeneral, 'oldHome', $event, boolean)"
              />
            </div>
            <div class="row">
              <div class="row__main">
                <p class="row__title">{{ t("checkUpdate") }}</p>
                <p class="row__hint">{{ t("updateHint") }} {{ t("currentVersion") }} v{{ version }}</p>
              </div>
              <button type="button" class="btn btn--sm" @click="checkForUpdates(version)">
                {{ t("checkUpdate") }}
              </button>
            </div>
          </div>

          <div class="field">
            <span class="field__label">{{ t("modelConcurrency") }}</span>
            <input
              v-model="concurrency"
              class="field__input"
              inputmode="numeric"
              :placeholder="t('concurrencyPlaceholder')"
              @change="saveGeneralField(commands.setGeneral, 'concurrency', concurrency, nonZeroU32)"
            />
            <span class="field__hint">{{ t("concurrencyHint") }}</span>
          </div>

          <div class="field">
            <span class="field__label">{{ t("modelBatchSize") }}</span>
            <input
              v-model="batchSize"
              class="field__input"
              inputmode="numeric"
              :placeholder="t('batchSizePlaceholder')"
              @change="saveGeneralField(commands.setGeneral, 'batchSize', batchSize, nonZeroU32)"
            />
            <span class="field__hint">{{ t("batchSizeHint") }}</span>
          </div>
        </div>
      </div>

      <div class="settings__foot">
        <span class="tiny">{{ t("footerHint") }}</span>
        <button type="button" class="btn btn--primary" @click="commands.saveConfig()">
          {{ label("save") }}
        </button>
      </div>
    </div>

    <Sheet
      :key="sheet ?? 'closed'"
      :open="sheet !== null"
      :title="sheetTitle"
      :initial="sheetInitial"
      :placeholder="sheetPlaceholder"
      @close="sheet = null"
      @confirm="onSheetConfirm"
    />
  </div>
</template>

<style scoped>
.settings {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  min-height: 0;
}

.settings__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.settings__card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.tab-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.tab-panel {
  position: absolute;
  inset: 0;
  padding: 18px 20px 6px;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  will-change: transform, opacity;
  /* 非活动面板彻底不接收事件，避免动画结束后挡住点击 */
  visibility: hidden;
  pointer-events: none;
  opacity: 0;
}

.tab-panel.is-active {
  visibility: visible;
  pointer-events: auto;
  opacity: 1;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.row__control {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}

.row__select {
  width: auto;
  min-width: 132px;
  max-width: 190px;
  height: 30px;
  font-size: 12.5px;
}

.settings__test {
  align-self: flex-start;
}

.settings__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 20px;
  border-top: 1px solid var(--a-hairline);
  background: color-mix(in srgb, var(--a-panel) 70%, transparent);
}

.themes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.theme {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  height: 74px;
  padding: 10px 12px;
  border-radius: var(--a-radius-md);
  border: 1px solid var(--a-hairline);
  color: inherit;
  overflow: hidden;
  transition: transform 0.2s var(--a-spring), box-shadow 0.2s var(--a-ease);
}

.theme:hover {
  transform: translateY(-1px);
  box-shadow: var(--a-elevation-soft);
}

.theme:active {
  transform: scale(0.985);
}

.theme.is-active {
  box-shadow:
    inset 0 0 0 2px var(--a-accent),
    var(--a-elevation-soft);
}

.theme__dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: inset 0 0 0 1px var(--a-hairline);
}

.theme__name {
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.72;
}

.tab-puff {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 140px;
  height: 140px;
  margin: -70px 0 0 -70px;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--a-accent) 45%, transparent) 0%,
    transparent 70%
  );
  pointer-events: none;
  z-index: 5;
}
</style>
