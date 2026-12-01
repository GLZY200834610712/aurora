<script setup lang="ts">
import { commands } from "@/services/cmds";
import { label } from "@/labels";
import appConfig from "../../../src-tauri/tauri.conf.json";

defineProps<{ subtitle?: string }>();

const version = appConfig.version;

// 窗口是全屏无边框自绘标题栏；macOS 系统仍会画自己的红绿灯，自绘的一份会重复。
const isMacOS = /Macintosh|Mac OS X/i.test(navigator.userAgent);

const minimize = async () => {
  await commands.minimize();
};

const close = async () => {
  await commands.close();
};
</script>

<template>
  <header class="titlebar">
    <div v-if="!isMacOS" class="titlebar__lights">
      <button
        type="button"
        class="light light--close"
        :aria-label="label('titlebarClose')"
        @click="close"
      />
      <button
        type="button"
        class="light light--min"
        :aria-label="label('titlebarMinimize')"
        @click="minimize"
      />
      <span class="light light--max" aria-hidden="true" />
    </div>

    <div class="titlebar__title">
      <strong>Aurora</strong>
      <span>v{{ version }}</span>
    </div>

    <div class="titlebar__trail">
      <slot name="trail" />
      <span v-if="subtitle" class="chip">{{ subtitle }}</span>
    </div>
  </header>
</template>
