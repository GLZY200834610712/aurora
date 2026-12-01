<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { openPath } from "@tauri-apps/plugin-opener";
import { commands } from "@/services/cmds";
import { showError } from "@/services/errors";
import { label, translated } from "@/labels";
import {
  chapterPercent,
  chapterTitle,
  courseInfo,
  courseTitle,
  taskHeadline,
} from "@/composables/useCourseStatus";
import type { AuroraView } from "@/components/aura/types";

const emit = defineEmits<{ (event: "navigate", value: AuroraView): void }>();

const cover = ref("");
const busy = ref(false);

watch(
  () => courseInfo.value.metadata.cover,
  async (src, _previous, onCleanup) => {
    let active = true;
    onCleanup(() => {
      active = false;
    });
    cover.value = "";
    if (!src) return;
    try {
      const image = await commands.loadCourseCover(src);
      if (active) cover.value = image;
    } catch (error) {
      console.error("课程封面加载失败:", src, error);
    }
  },
  { immediate: true },
);

const circumference = 2 * Math.PI * 42;
const ringOffset = computed(
  () => circumference - (circumference * chapterPercent.value) / 100,
);

const stateText = computed(() => {
  switch (courseInfo.value.state) {
    case "executing":
      return label("stateLearning");
    case "finished":
      return label("stateChapterDone");
    default:
      return label("stateWaiting");
  }
});

const completedText = computed(() =>
  translated(
    `Completed ${courseInfo.value.chapter.completed} / ${courseInfo.value.chapter.total} task points`,
    `已完成 ${courseInfo.value.chapter.completed} / ${courseInfo.value.chapter.total} 个任务点`,
  ),
);

/* 运行提示沿用旧 InfoPanel 的五条限制说明，随语言切换。 */
const tips = computed(() => [
  {
    title: translated("Assignments & exams", "作业与考试"),
    body: translated(
      "The script only fills and saves drafts; submitting is still up to you.",
      "脚本只填写并暂存，交卷与提交由你手动完成。",
    ),
  },
  {
    title: translated("Lost saves", "保存丢失"),
    body: translated(
      "For a long paper raise Delay to 1-2 s first, and confirm every answer card turned blue before submitting.",
      "整卷题量大时先把「等待时间」调到 1～2 秒，交卷前确认答题卡每题都已变蓝。",
    ),
  },
  {
    title: translated("Stopping a run", "停止运行"),
    body: translated(
      "Reload or Home in the toolbar interrupts the run; after a reload you must confirm the start again.",
      "用工具栏的刷新或首页即可中断，刷新后需重新确认启动。",
    ),
  },
  {
    title: translated("Playback speed", "倍速"),
    body: translated(
      "Some courses unlock by watch time; leave Speed Lock empty when task points stop completing at higher speed.",
      "部分课程按观看时长解锁，倍速后任务点不完成时请把「锁定倍速」留空。",
    ),
  },
  {
    title: translated("Rate limits", "限流"),
    body: translated(
      "A 429 in the log means the service is throttling; the app waits and retries serially.",
      "日志出现 429 表示服务限流，程序会自动等待并改为串行重试。",
    ),
  },
]);

const act = async (action: () => Promise<unknown>, message: string) => {
  if (busy.value) return;
  busy.value = true;
  try {
    await action();
  } catch (error) {
    await showError(message, error);
  } finally {
    busy.value = false;
  }
};

const openChaoxing = () => act(() => commands.goHome(), label("errGoHome"));
const reload = () => act(() => commands.reload(), label("errReload"));

const openDataDirectory = async () => {
  try {
    const paths = await commands.paths();
    const directory = paths.dirs?.data;
    if (directory) await openPath(directory);
  } catch (error) {
    await showError(label("errDataDirectory"), error);
  }
};

onMounted(() => {
  void commands.currentUrl().catch(() => undefined);
});
</script>

<template>
  <div class="course rise scroll">
    <article class="card hero">
      <div class="hero__top">
        <div class="hero__media">
          <div v-if="cover" class="hero__cover">
            <img :src="cover" class="hero__glow" aria-hidden="true" alt="" />
            <img :src="cover" class="hero__image" :alt="label('coverAlt')" />
          </div>
          <div v-else class="hero__placeholder">
            <span>{{ label("coursePending") }}</span>
          </div>
        </div>

        <div class="hero__body">
          <span class="chip hero__chip">
            <span class="dot" :class="{ 'is-live': courseInfo.state === 'executing', 'is-done': courseInfo.state === 'finished' }" />
            {{ stateText }}
          </span>
          <h1 class="h1 hero__title">{{ courseTitle }}</h1>
          <p class="hero__chapter">{{ chapterTitle }}</p>
          <p class="hero__task">{{ taskHeadline }}</p>
        </div>

        <div class="hero__ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle class="ring__track" cx="50" cy="50" r="42" />
            <circle
              class="ring__value"
              cx="50"
              cy="50"
              r="42"
              :stroke-dasharray="circumference"
              :stroke-dashoffset="ringOffset"
            />
          </svg>
          <div class="hero__ring-label">
            <strong>{{ chapterPercent }}%</strong>
            <span>{{ label("chapterLabel") }}</span>
          </div>
        </div>
      </div>

      <div class="hero__bar">
        <div class="hero__meter">
          <div class="meter">
            <span class="meter__fill" :style="{ width: `${chapterPercent}%` }" />
          </div>
          <span class="tiny">{{ completedText }}</span>
        </div>
        <div class="hero__actions">
          <button type="button" class="btn btn--sm" :disabled="busy" @click="reload">{{ label("refresh") }}</button>
          <button type="button" class="btn btn--sm btn--primary" :disabled="busy" @click="openChaoxing">
            {{ label("openChaoxing") }}
          </button>
        </div>
      </div>
    </article>

    <article class="card task">
      <div class="card__head">
        <p class="card__title">{{ label("currentProgress") }}</p>
        <div class="card__actions">
          <button type="button" class="btn btn--ghost btn--sm" @click="openDataDirectory">
            {{ label("dataDirectory") }}
          </button>
        </div>
      </div>
      <div class="card__body task__body">
        <div class="task__grid">
          <div class="task__stat">
            <span class="tiny">{{ label("chapterPosition") }}</span>
            <strong>{{ courseInfo.chapter.index + 1 }}<i>/{{ Math.max(courseInfo.chapter.total, 1) }}</i></strong>
          </div>
          <div class="task__stat">
            <span class="tiny">{{ label("tabPosition") }}</span>
            <strong>{{ courseInfo.tab.index + 1 }}<i>/{{ Math.max(courseInfo.tab.total, 1) }}</i></strong>
          </div>
          <div class="task__stat">
            <span class="tiny">{{ label("taskPosition") }}</span>
            <strong>{{ courseInfo.task.index + 1 }}</strong>
          </div>
          <div class="task__stat">
            <span class="tiny">{{ label("taskType") }}</span>
            <strong class="task__kind">{{ courseInfo.task.category || "—" }}</strong>
          </div>
        </div>
      </div>
    </article>

    <article class="card tips">
      <div class="card__head">
        <p class="card__title">{{ label("runTips") }}</p>
      </div>
      <div class="card__body tips__body">
        <div v-for="(tip, index) in tips" :key="tip.title" class="tips__item">
          <span class="tips__badge">{{ index + 1 }}</span>
          <p><strong>{{ tip.title }}</strong>：{{ tip.body }}</p>
        </div>
        <div class="tips__actions">
          <button type="button" class="btn btn--sm" @click="emit('navigate', 'settings')">{{ label("openSettings") }}</button>
          <button type="button" class="btn btn--sm" @click="emit('navigate', 'guide')">{{ label("openGuide") }}</button>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
/* 主视图是唯一没有滚动兜底的列；矮屏（125%/150% 缩放）下三张卡片超出可用高度，
   必须能滚到底，否则「运行提示」会被裁掉且不可达。 */
.course {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
  flex: 1;
  padding-right: 4px;
}

.hero {
  flex: 0 0 auto;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.hero__top {
  display: flex;
  align-items: center;
  gap: 18px;
  min-width: 0;
}

.hero__media {
  flex: 0 0 208px;
  min-width: 0;
}

.hero__cover {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
}

.hero__image {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: var(--a-radius-md);
  box-shadow: var(--a-elevation-soft);
}

.hero__glow {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: var(--a-radius-md);
  transform: translateY(14px) scale(0.92);
  filter: blur(20px) saturate(150%);
  opacity: 0.62;
}

.hero__placeholder {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: var(--a-radius-md);
  display: grid;
  place-items: center;
  color: color-mix(in srgb, var(--a-ink) 55%, transparent);
  background:
    radial-gradient(120% 120% at 12% 8%, color-mix(in srgb, var(--a-accent) 35%, transparent), transparent 62%),
    linear-gradient(150deg, var(--a-panel-2), var(--a-track));
  border: 1px solid var(--a-hairline);
  font-size: 12.5px;
}

.hero__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.hero__chip {
  align-self: flex-start;
}

.hero__title {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  user-select: text;
  font-size: 23px;
}

.hero__chapter {
  font-size: 13px;
  color: var(--a-ink-2);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  user-select: text;
}

.hero__task {
  font-size: 12px;
  color: var(--a-ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero__ring {
  position: relative;
  flex: 0 0 96px;
  width: 96px;
  height: 96px;
}

.hero__ring svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.ring__track {
  fill: none;
  stroke: var(--a-track);
  stroke-width: 9;
}

.ring__value {
  fill: none;
  stroke: var(--a-accent);
  stroke-width: 9;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.7s var(--a-ease);
  filter: drop-shadow(0 4px 10px color-mix(in srgb, var(--a-accent) 45%, transparent));
}

.hero__ring-label {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
}

.hero__ring-label strong {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.hero__ring-label span {
  font-size: 9.5px;
  color: var(--a-ink-3);
}

.hero__bar {
  display: flex;
  align-items: center;
  gap: 16px;
}

.hero__meter {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.hero__actions {
  display: flex;
  gap: 6px;
}

.task {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
}

.task__body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.task__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.task__stat {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 9px 11px;
  border-radius: var(--a-radius-sm);
  background: var(--a-panel-2);
  border: 1px solid var(--a-hairline);
  min-width: 0;
}

.task__stat strong {
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.task__stat i {
  font-style: normal;
  font-size: 11px;
  font-weight: 500;
  color: var(--a-ink-3);
}

.task__kind {
  font-size: 13px !important;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tips {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
}

.tips__body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tips__item {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--a-ink-2);
  user-select: text;
}

.tips__item strong {
  color: var(--a-ink);
  font-weight: 600;
}

.tips__badge {
  flex: 0 0 18px;
  width: 18px;
  height: 18px;
  border-radius: var(--a-radius-2xs);
  display: grid;
  place-items: center;
  font-size: 10.5px;
  font-weight: 650;
  color: var(--a-accent);
  background: color-mix(in srgb, var(--a-accent) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--a-accent) 24%, transparent);
}

.tips__actions {
  margin-top: 4px;
  display: flex;
  gap: 8px;
}
</style>
