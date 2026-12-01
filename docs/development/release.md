# 发布与更新

发布入口是 [Release 工作流](../../.github/workflows/release.yml)。推送 `v*` 标签后，工作流在 Windows 上构建
MSI 与便携版 exe，用私钥签名更新包，生成 `latest.json` 并发布到 GitHub Release，同时把清单写入 `updates` 分支。

## 发布准备

仓库 Secrets：

| Secret | 用途 |
| --- | --- |
| `TAURI_SIGNING_PRIVATE_KEY` | 与 `config/build.json` 中 `updater.pubkey` 配套的私钥 |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | 私钥密码 |

发布步骤：

1. 修改 `config/build.json` 的 `version`，运行 `pnpm sync:config`（需要 cargo 在 PATH 中）。
2. 在 `.github/release-notes/` 写 `v<版本>.md`。
3. 提交并推送 `main`，再推同名标签：`git tag v1.0.2 && git push origin v1.0.2`。
4. 等待 Release 工作流完成，核对附件：`aurora-<版本>-win-x64.exe`、`.msi`、`.msi.sig`、`latest.json`。

## 客户端如何更新

- 更新端点（`config/build.json` → `updater.endpoints`）按顺序尝试：
  1. `https://raw.githubusercontent.com/GLZY200834610712/aurora/updates/latest.json`
  2. `https://github.com/GLZY200834610712/aurora/releases/latest/download/latest.json`

  第一条由工作流在发布后立即刷新，避免 Release 下载域名（CDN）缓存导致新版本延迟数分钟才可见。

- 便携版：清单里的 `windows-x86_64.url` 指向 MSI，客户端把扩展名换成同名 exe 下载，
  由 `install_portable_update` 命令在程序退出后替换自身并重启。
- 安装版（MSI）：交给 Tauri updater 静默安装，macOS 安装后重启。

## 本地验证更新流程

```powershell
node tests/updater/cli.ts
```

本地 mock 服务会构造一次完整检查、下载与安装流程，不访问线上端点。
