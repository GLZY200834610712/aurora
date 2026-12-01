# Aurora

学习通课程助手，Tauri v2 + Rust + Vue 3。

- 自动完成课程任务点（视频、音频、文档、测验、课堂活动）
- AI 答题：单选、多选、判断、填空、简答、连线
- 作业与考试：整卷预览逐题填写并暂存；不支持预览时按题采集、回填、暂存
- 桌面端内置学习通页面，自带模型供应商配置、主题与更新检查

## 开发

```powershell
pnpm install
pnpm tauri dev
```

## 构建与发布

```powershell
pnpm tauri build --bundles msi
```

推送到 `v*` 标签后，`.github/workflows/release.yml` 会构建 MSI 与便携版、签名更新包，
生成 `latest.json` 并发布 Release。仓库 Secrets 需要：

| Secret | 用途 |
| --- | --- |
| `TAURI_SIGNING_PRIVATE_KEY` | 与 `config/build.json` 更新公钥配套的私钥 |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | 私钥密码 |

客户端启动后会读取 `https://github.com/GLZY200834610712/aurora/releases/latest/download/latest.json`
检查更新：安装版直接安装，便携版下载同名 exe 后自动替换并重启。
