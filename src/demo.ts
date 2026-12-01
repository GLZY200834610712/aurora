/**
 * 设计预览用的最小 IPC 桩。
 *
 * 只在 URL 带 `?demo` 时安装：直接打开构建产物即可查看界面，不需要 Tauri 运行时。
 * 它不做任何真实请求，也不会写入配置；正式运行时该文件不会生效。
 */
import { courseInfo } from "@/composables/useCourseStatus";

const cover = () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="512">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#1d3f6e"/>
        <stop offset="0.55" stop-color="#2f6f8f"/>
        <stop offset="1" stop-color="#7fb2a8"/>
      </linearGradient>
      <radialGradient id="s" cx="0.25" cy="0.15" r="0.9">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/>
        <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="640" height="512" fill="url(#g)"/>
    <rect width="640" height="512" fill="url(#s)"/>
    <g fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="3">
      <path d="M60 300c90-70 170-70 260 0s170 70 260 0"/>
      <path d="M60 356c90-70 170-70 260 0s170 70 260 0" stroke-opacity="0.5"/>
    </g>
    <text x="60" y="120" fill="#ffffff" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="42" font-weight="600">军事理论</text>
    <text x="60" y="168" fill="#ffffff" fill-opacity="0.75" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="20">同济大学版</text>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
};

const providers = [
  {
    name: "DeepSeek",
    isCustom: false,
    protocol: "OpenAIChatCompletions",
    baseUrl: "https://api.deepseek.com/chat/completions",
    apiKey: "sk-6f1c4d8e2b7a4c0d9e3f5a1b8c6d2e4f",
    models: ["deepseek-flash", "deepseek-v4-pro"],
    chosenModel: 0,
  },
  {
    name: "SiliconFlow",
    isCustom: false,
    protocol: "OpenAIChatCompletions",
    baseUrl: "https://api.siliconflow.cn/v1/chat/completions",
    apiKey: null,
    models: ["deepseek-ai/DeepSeek-V4.1-Flash", "Qwen/Qwen3.8-27B"],
    chosenModel: 0,
  },
];

const answers: Record<string, unknown> = {
  current_theme: new URLSearchParams(location.search).get("theme") ?? "gentian",
  platform: "windows",
  providers,
  current_provider: "DeepSeek",
  options: { muteWebview: true, lockSpeed: null, switchingCd: 1, quizReview: false },
  general: { labelLanguage: "zh", oldHome: true, concurrency: 10, batchSize: 5 },
  paths: {
    dirs: { logs: "C:\\Users\\zhang\\AppData\\Roaming\\top.unraous.uxs\\logs", data: "C:\\Users\\zhang\\AppData\\Roaming\\top.unraous.uxs" },
    files: { config: "C:\\Users\\zhang\\AppData\\Roaming\\top.unraous.uxs\\config.toml" },
  },
  current_url: "https://mooc1.chaoxing.com/mycourse/studentstudy?courseId=267075930&clazzid=88451221&chapterId=7788991",
  can_go_back: true,
  can_go_forward: false,
  course_automation: true,
  healthy: "ok",
};

const invoke = async (command: string) => {
  const name = command.replace(/^plugin:[a-z-]+\|/, "");
  if (name === "load_course_cover") return cover();
  if (name === "confirm") return true;
  if (name === "check_update") return null;
  if (name === "is_msi_install") return false;
  if (name in answers) return answers[name];
  if (name === "read_exam_state") return null;
  if (name === "take_completed_task") return false;
  return null;
};

const install = () => {
  const target = window as unknown as Record<string, unknown>;
  target.__TAURI_INTERNALS__ = {
    invoke,
    transformCallback: (callback: unknown) => callback,
    metadata: { currentWindow: { label: "main" }, currentWebview: { label: "chaoxing" } },
  };

  courseInfo.value = {
    state: "executing",
    metadata: { title: "军事理论（同济大学版）", cover: "demo://cover" },
    chapter: { title: "第五章 国家安全形势与总体国家安全观", index: 4, completed: 26, total: 42 },
    tab: { index: 1, total: 3 },
    task: { index: 2, category: "Video" },
  };
};

export const installDemoBridge = () => {
  if (!location.search.includes("demo")) return false;
  install();
  return true;
};
