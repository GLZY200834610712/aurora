import { computed, ref } from "vue";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import {
  commands,
  type ChapterProgressPayload,
  type CourseMetadata,
  type CourseStatus,
  type TabProgressPayload,
  type TaskProgressPayload,
} from "@/services/cmds";
import { label, translated } from "@/labels";

/** 主界面与状态卡共用的课程运行状态；同一时刻只保留一个事件监听。 */
export interface CourseInfo {
  state: "loading" | "executing" | "finished";
  metadata: CourseMetadata;
  chapter: ChapterProgressPayload;
  tab: TabProgressPayload;
  task: TaskProgressPayload;
}

const initialCourseInfo = (): CourseInfo => ({
  state: "loading",
  metadata: { title: "", cover: "" },
  chapter: { title: "", index: 0, completed: 0, total: 0 },
  tab: { index: 0, total: 0 },
  task: { index: 0, category: "" },
});

export const courseInfo = ref<CourseInfo>(initialCourseInfo());

let unlistenStatus: UnlistenFn | null = null;
let listening = false;

export const chapterPercent = computed(() => {
  const { completed, total } = courseInfo.value.chapter;
  return total > 0 ? Math.round((completed / total) * 100) : 0;
});

export const taskHeadline = computed(() => {
  switch (courseInfo.value.state) {
    case "loading":
      return label("taskPending");
    case "executing": {
      const tab = courseInfo.value.tab.index + 1;
      const task = courseInfo.value.task.index + 1;
      const category = courseInfo.value.task.category;
      const categories: Record<string, string> = {
        Video: label("videoTask"),
        Audio: label("audioTask"),
        PDF: label("pdfTask"),
        Quiz: label("quizTask"),
        Other: label("otherTask"),
      };
      const name = categories[category] ?? category;
      return translated(
        `Tab ${tab}, task ${task}: ${name}`,
        `本章节第 ${tab} - ${task} 任务点：${name}`,
      );
    }
    default:
      return label("tasksFinished");
  }
});

export const courseTitle = computed(
  () => courseInfo.value.metadata.title || label("coursePending"),
);

export const chapterTitle = computed(
  () => courseInfo.value.chapter.title || label("chapterPending"),
);

const queryCourseMeta = async (): Promise<CourseMetadata> => {
  const url = await commands.currentUrl();
  const courseId = url ? new URL(url).searchParams.get("courseId") : null;
  const meta = courseId ? await commands.queryCourseMeta(courseId) : null;
  return meta ?? { title: "", cover: "" };
};

const applyStatus = async (status: CourseStatus) => {
  switch (status.kind) {
    case "start":
      courseInfo.value.state = "executing";
      courseInfo.value.metadata = await queryCourseMeta();
      break;
    case "chapter":
      courseInfo.value.chapter = status.payload;
      break;
    case "tab":
      courseInfo.value.tab = status.payload;
      break;
    case "task":
      courseInfo.value.task = status.payload;
      break;
    case "cancel":
      courseInfo.value = initialCourseInfo();
      break;
    case "finish":
      courseInfo.value.state = "finished";
      break;
    default:
      console.error("不支持的课程状态：", status.kind);
      break;
  }
};

export const startCourseStatus = async () => {
  if (listening) return;
  listening = true;
  unlistenStatus = await listen<CourseStatus>("status-update", (event) => {
    void applyStatus(event.payload);
  });
};

export const stopCourseStatus = () => {
  unlistenStatus?.();
  unlistenStatus = null;
  listening = false;
};

export const resetCourseInfo = () => {
  courseInfo.value = initialCourseInfo();
};
