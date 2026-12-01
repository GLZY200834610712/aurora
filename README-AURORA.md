# Aurora — uXueScript 的苹果风界面版

在保留 uXueScript 全部功能的前提下，重做了主界面视觉与交互：

- **同一套后端**：`src-tauri/`、`injected/`、LLM 答题链路、字体解密、考试两遍遍历全部原样保留，命令与事件契约未改。
- **新界面**：毛玻璃分层、SF 字体栈、iOS 风格分段控件与开关、圆角卡片、进度环、明暗双模式（跟随所选主题）。
- **三大视图**：课程 / 配置 / 指南；右侧固定状态卡 + 快捷设置 + 学习通页面。

## 目录

```
aurora/
├─ src/                    新的界面层
│  ├─ App.vue              窗口骨架（标题栏 / 侧栏 / 内容区）
│  ├─ aura.css             设计系统（颜色、圆角、控件、动效）
│  ├─ views/               CourseView / SettingsView / GuideView
│  ├─ components/aura/     TitleBar、Rail、StatusCard、QuickCard、ui/*
│  ├─ demo.ts              仅 ?demo 生效的 IPC 桩，用于无后端预览
│  └─ services|composables|labels.ts|theme.ts   与上游一致
├─ src-tauri/              后端（未修改）
├─ injected/               注入脚本（未修改）
├─ dist/                   已构建的前端产物
└─ preview/
   ├─ serve.mjs            本地静态预览服务器
   └─ shot-*.png           界面截图
```

## 先看界面（不需要任何工具链）

```powershell
node preview/serve.mjs
# 浏览器打开 http://127.0.0.1:4599/main.html?demo
# 其他页面：?demo&view=settings / ?demo&view=guide
# 深色：  ?demo&theme=iris      （charcoal / iris / dahlia / poppy / lotus / hydrangea）
```

`?demo` 会安装一个只读的 IPC 桩并注入示例课程数据，不会读写配置、不会发出任何请求。

## 开发模式（需要 Node + Rust）

```powershell
pnpm install
pnpm tauri dev            # 走 src-tauri 真后端，端口 1425
```

## 构建 Windows 安装包

```powershell
# 缺工具链时先装（Node + Rustup + VS Build Tools）：
powershell -ExecutionPolicy Bypass -File .\scripts\build-aurora.ps1 -InstallToolchain

# 构建：
powershell -ExecutionPolicy Bypass -File .\scripts\build-aurora.ps1
```

产物在 `target/release/bundle/`（nsis 安装包与 msi）。

## 与 Rust 端的比例对齐

原生学习通 Webview 由 `src-tauri/src/app/webview.rs` 按窗口比例定位：

```
x = 0.51 × 宽   y = 0.46 × 高   w = 0.48 × 宽   h = 0.48 × 高
```

界面里对应 `--a-webview-left/top/width/height`（`src/aura.css`）与 `.top-stack` 的固定高度，
保证卡片不会被原生页面遮挡。改动其中任一侧都要同步另一侧。

## 已知限制

- 原生子 Webview 是矩形，无法做圆角裁切；界面用外框与阴影让它看起来像一块面板。
- 主题面板保留上游 14 套配色；深色主题下主按钮文字自动转深色以保证对比度。
