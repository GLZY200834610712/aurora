import { readonly, ref } from "vue";
import { commands, type LabelLanguage } from "@/services/cmds";
import type { ThemeName } from "@/theme";

const language = ref<LabelLanguage>("en");
export const labelLanguage = readonly(language);

const labels = {
  muteCourse: { en: "Mute Video", zh: "自动静音" },
  lockPlayspeed: { en: "Speed Lock", zh: "锁定倍速" },
  switchingCd: { en: "Delay", zh: "等待时间" },
  quizReview: { en: "Review Answers", zh: "人工核验" },
  provider: { en: "Provider", zh: "模型供应商" },
  model: { en: "Model", zh: "模型" },
  modelConcurrency: { en: "Concurrency", zh: "请求并发数" },
  modelBatchSize: { en: "Batch Size", zh: "每批题数" },
  oldHome: { en: "Old Chaoxing Home", zh: "旧版学习通主页" },
  endpoint: { en: "Endpoint", zh: "请求地址" },
  apiKey: { en: "API Key", zh: "API 密钥" },
  labelLanguage: { en: "Language", zh: "语言" },
  tabApi: { en: "API", zh: "模型" },
  tabCourse: { en: "Course", zh: "课程" },
  tabTheme: { en: "Theme", zh: "主题" },
  tabGeneral: { en: "General", zh: "通用" },
  configSections: { en: "Configuration sections", zh: "设置分类" },
  configuration: { en: "Configuration", zh: "配置" },
  confirmation: { en: "Confirmation", zh: "确认" },
  save: { en: "Save", zh: "保存" },
  testConnection: { en: "Test Connection", zh: "测试连接" },
  testing: { en: "Testing...", zh: "检测中···" },
  connectionFailed: { en: "Connection failed:", zh: "连接失败：" },
  connectionSuccess: {
    en: "Connection successful.\nThe model answered the test question.",
    zh: "连接成功。\n已收到模型对测试问题的有效回答，当前 API 与模型可正常用于答题。",
  },
  cancel: { en: "Cancel", zh: "取消" },
  create: { en: "New", zh: "新增" },
  edit: { en: "Edit", zh: "编辑" },
  remove: { en: "Delete", zh: "删除" },
  colorTheme: { en: "Color theme", zh: "配色主题" },
  userGuide: { en: "User Guide", zh: "使用指南" },
  coursePending: { en: "Pending . . .", zh: "课程待加载···" },
  chapterPending: { en: "Chapter not ready", zh: "章节待加载" },
  taskPending: { en: "Task not ready", zh: "任务点待加载" },
  tasksFinished: { en: "All done", zh: "所有任务点均已完成" },
  videoTask: { en: "Video", zh: "视频" },
  audioTask: { en: "Audio", zh: "音频" },
  pdfTask: { en: "Document", zh: "文档" },
  quizTask: { en: "Quiz", zh: "测验" },
  otherTask: { en: "Other", zh: "其他" },
  coursePage: { en: "Course", zh: "课程页面" },
  dataDirectory: { en: "Logs & Config", zh: "日志/配置目录" },
  checkUpdate: { en: "Check for updates", zh: "检查更新" },
  updateAvailable: { en: "Update available", zh: "发现新版本" },
  updateFailed: { en: "Update failed:", zh: "更新失败：" },
  updateHint: {
    en: "Downloads the latest release and restarts Aurora.",
    zh: "下载最新版本后自动替换并重启 Aurora。",
  },
  currentVersion: { en: "Current version", zh: "当前版本" },
  languageDescription: {
    en: "认真的，你真的确定要改这个选项吗",
    zh: "好吧，这是你的自由",
  },

  /* ------------------------------------------------------------- 外壳 */

  railCourse: { en: "Courses", zh: "课程" },
  railSettings: { en: "Settings", zh: "配置" },
  railGuide: { en: "Guide", zh: "指南" },
  mainNavigation: { en: "Main navigation", zh: "主导航" },
  webviewSlot: { en: "Chaoxing page", zh: "学习通页面" },
  webviewPlaceholder: {
    en: "The Chaoxing page renders in this area",
    zh: "学习通页面在此区域显示",
  },
  titlebarClose: { en: "Close", zh: "关闭" },
  titlebarMinimize: { en: "Minimize", zh: "最小化" },

  /* ------------------------------------------------------------ 状态卡 */

  stateRunning: { en: "Running", zh: "运行中" },
  stateFinished: { en: "Finished", zh: "已完成" },
  stateIdle: { en: "Not started", zh: "待开始" },
  noPageLoaded: { en: "No page loaded yet", zh: "尚未打开页面" },
  navBack: { en: "Back", zh: "后退" },
  navForward: { en: "Forward", zh: "前进" },
  navHome: { en: "Chaoxing home", zh: "学习通首页" },
  zoomOut: { en: "Zoom out", zh: "缩小" },
  zoomIn: { en: "Zoom in", zh: "放大" },

  /* ------------------------------------------------------------ 快捷卡 */

  quickSettings: { en: "Quick Settings", zh: "快捷设置" },
  quickApplied: { en: "Applies immediately", zh: "立即生效" },
  quickDelayHint: {
    en: "Wait before each fill; raise it for long papers.",
    zh: "每次填题前的等待，题量大时调高。",
  },
  quickMuteHint: {
    en: "Mutes course audio and video automatically.",
    zh: "课程音视频自动静音。",
  },

  /* ------------------------------------------------------------ 对话框 */

  dialogConfirm: { en: "OK", zh: "确定" },
  rename: { en: "Rename", zh: "改名" },
  sheetProviderCreate: { en: "New provider", zh: "新增供应商" },
  sheetProviderRename: { en: "Rename provider", zh: "重命名供应商" },
  sheetModelCreate: { en: "New model", zh: "新增模型" },
  sheetModelRename: { en: "Rename model", zh: "重命名模型" },
  sheetProviderPlaceholder: { en: "Provider name", zh: "供应商名称" },
  sheetModelPlaceholder: { en: "Model ID", zh: "模型 ID" },

  /* ------------------------------------------------------------ 课程页 */

  stateLearning: { en: "Learning automatically", zh: "自动学习中" },
  stateChapterDone: { en: "Chapter finished", zh: "本章节已完成" },
  stateWaiting: { en: "Waiting to start", zh: "等待启动" },
  chapterLabel: { en: "Chapter", zh: "章节" },
  coverAlt: { en: "Course cover", zh: "课程封面" },
  refresh: { en: "Refresh", zh: "刷新" },
  openChaoxing: { en: "Open Chaoxing", zh: "打开学习通" },
  currentProgress: { en: "Current progress", zh: "当前进度" },
  chapterPosition: { en: "Chapter position", zh: "章节位置" },
  tabPosition: { en: "Tab", zh: "页签" },
  taskPosition: { en: "Task point", zh: "任务点" },
  taskType: { en: "Type", zh: "类型" },
  runTips: { en: "Run notes", zh: "运行提示" },
  openSettings: { en: "Open settings", zh: "打开配置" },
  openGuide: { en: "Read the guide", zh: "查看使用指南" },

  /* ------------------------------------------------------------ 设置页 */

  providerHint: {
    en: "Pick the provider used for AI answering. Custom OpenAI-compatible endpoints are supported.",
    zh: "选择用于 AI 答题的服务商，可新增自定义 OpenAI 兼容接口。",
  },
  modelHint: {
    en: "The model id must match the provider console exactly, e.g. glm-4.7-flash.",
    zh: "模型名需与服务商控制台完全一致，例如 glm-4.7-flash。",
  },
  endpointHint: {
    en: "Custom services must speak the OpenAI Chat Completions shape.",
    zh: "自定义服务需兼容 OpenAI Chat Completions 格式。",
  },
  apiKeyHint: {
    en: "The key lives in the local config file; do not share that file.",
    zh: "密钥保存在本机配置文件中，请勿分享该文件。",
  },
  muteHint: {
    en: "Mutes course audio and video while learning.",
    zh: "开启后课程音视频自动静音。",
  },
  quizReviewHint: {
    en: "Review the answers by hand before a quiz is submitted.",
    zh: "提交测验前先人工核验答案。",
  },
  lockSpeedPlaceholder: {
    en: "e.g. 2 for double speed, empty to keep it",
    zh: "例如 2 表示两倍速，留空不调整",
  },
  lockSpeedHint: {
    en: "Some courses unlock by watch time; leave it empty when task points stop completing.",
    zh: "部分课程按观看时长解锁，倍速后不完成时请留空。",
  },
  switchingCdPlaceholder: {
    en: "Seconds, empty for no extra wait",
    zh: "单位：秒，留空不额外等待",
  },
  switchingCdHint: {
    en: "Wait before each fill; 1s by default. Use 1-2s for long papers so the platform keeps the saves.",
    zh: "每次填题前的等待时间，默认 1 秒。题量大或考试整卷预览时建议设为 1～2 秒，避免平台忽略保存请求。",
  },
  oldHomeHint: {
    en: "Takes effect the next time you open Home or restart the app.",
    zh: "下次点击 Home 或启动应用时生效。",
  },
  concurrencyPlaceholder: { en: "Default 10", zh: "默认 10" },
  concurrencyHint: {
    en: "Upper bound of parallel answering requests; throttled runs fall back to serial retries.",
    zh: "同时发送的答题请求上限；遇到限流会降为串行重试。",
  },
  batchSizePlaceholder: { en: "Default 5", zh: "默认 5" },
  batchSizeHint: {
    en: "Maximum questions per request; lower it for long or image-heavy papers.",
    zh: "每次请求最多包含的题目数；题目较长或含图片时减小。",
  },
  footerHint: {
    en: "Edits live in memory; Save persists them to config.toml.",
    zh: "改动会立即写入内存，保存后持久化到 config.toml。",
  },

  /* -------------------------------------------------------------- 错误 */

  errGoBack: { en: "Could not go back:", zh: "后退失败：" },
  errGoForward: { en: "Could not go forward:", zh: "前进失败：" },
  errReload: { en: "Could not reload:", zh: "刷新失败：" },
  errGoHome: { en: "Could not open Chaoxing:", zh: "打开学习通失败：" },
  errZoom: { en: "Could not change the zoom level:", zh: "设置缩放失败：" },
  errBrowserState: {
    en: "Could not read the page state:",
    zh: "读取浏览器状态失败：",
  },
  errDataDirectory: {
    en: "Could not open the data directory:",
    zh: "打开数据目录失败：",
  },
  errLanguageSwitch: {
    en: "Could not switch the language:",
    zh: "切换语言失败：",
  },
  errOpenIssues: {
    en: "Could not open GitHub Issues:",
    zh: "打开 GitHub Issues 失败：",
  },
  errThemeSave: { en: "Could not update the theme:", zh: "更新主题失败：" },
  errCourseOptions: { en: "Course option failed:", zh: "课程配置操作失败：" },
  errGeneralOptions: { en: "General option failed:", zh: "通用配置操作失败：" },
  errQuickOptions: { en: "Quick setting failed:", zh: "快捷设置操作失败：" },
} as const;

const flowerNames = {
  gentian: { en: "Gentian", zh: "青嵐" },
  delphinium: { en: "Delphinium", zh: "翠雀" },
  camellia: { en: "Camellia", zh: "山茶" },
  gardenia: { en: "Gardenia", zh: "梔子" },
  marigold: { en: "Marigold", zh: "金盞" },
  cornflower: { en: "Cornflower", zh: "矢車" },
  charcoal: { en: "Charcoal", zh: "墨石" },
  iris: { en: "Iris", zh: "鳶尾" },
  dahlia: { en: "Dahlia", zh: "金蕊" },
  poppy: { en: "Jade Vine", zh: "碧蘿" },
  peony: { en: "Peony", zh: "胭脂" },
  wisteria: { en: "Wisteria", zh: "紫藤" },
  lotus: { en: "Lotus", zh: "蓮華" },
  hydrangea: { en: "Hydrangea", zh: "繡球" },
} satisfies Record<ThemeName, { en: string; zh: string }>;

export function translated(en: string, zh: string): string {
  return language.value === "en" ? en : zh;
}

export function themeLabel(name: ThemeName): string {
  return flowerNames[name][language.value];
}

export function label(key: keyof typeof labels): string {
  return labels[key][language.value];
}

export async function loadLabelLanguage() {
  const general = await commands.general();
  language.value = general.labelLanguage ?? "en";
  return general;
}

export async function setLabelLanguage(value: LabelLanguage) {
  const general = await commands.general();
  await commands.setGeneral({ ...general, labelLanguage: value });
  language.value = value;
}
