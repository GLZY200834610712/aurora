import { Resource } from "@tauri-apps/api/core";
import { relaunch } from "@tauri-apps/plugin-process";
import { openUrl } from "@tauri-apps/plugin-opener";
import { commands } from "@/services/cmds";
import { showError } from "@/services/errors";
import { label } from "@/labels";
import config from "../../config/build.json";

/**
 * 检查并安装更新。
 *
 * - 便携版（直接运行的 exe）：下载新版本后由后台脚本替换自身并重启。
 * - 安装版（MSI）：交给 Tauri updater 静默安装。
 * - 其它平台：安装后按需重启。
 */
export async function checkForUpdates(currentVersion: string) {
  let update: Awaited<ReturnType<typeof commands.checkUpdate>>;
  let resource: Resource | undefined;
  let acceptedUpdate = false;
  try {
    update = await commands.checkUpdate();
    if (!update) return;
    resource = new Resource(update.rid);

    const platform = await commands.platform();
    const isMsiInstall = await commands.isMsiInstall();
    const portable = platform === "windows" && isMsiInstall === false;

    const action = portable ? "现在下载并自动替换当前程序吗？" : "现在下载并安装吗？";
    const accepted = await commands.confirm(
      `发现新版本 v${update.version}（当前 v${currentVersion}）。${action}${update.body ? `\n\n${update.body}` : ""}`,
      { title: `${label("updateAvailable")} v${update.version}`, readSeconds: 3 },
    );
    if (!accepted) return;
    acceptedUpdate = true;

    if (portable) {
      // 清单里的 windows 条目指向 MSI；便携版下载同名 exe，由 Rust 侧替换自身。
      await commands.installPortableUpdate(update.url.replace(/\.msi$/i, ".exe"));
      return;
    }

    const installed = await commands.downloadUpdate(update.rid);
    if (installed && platform === "macos") await relaunch();
  } catch (error) {
    if (acceptedUpdate) {
      await showError(label("updateFailed"), error);
    } else {
      // 更新检查失败属正常情况（离线、镜像不可用），只提示可手动前往下载页。
      console.warn("检查更新失败", error, config.updater.release_url);
      await openUrl(config.updater.release_url).catch(() => undefined);
    }
  } finally {
    try {
      await resource?.close();
    } catch (error) {
      console.warn("释放更新检查资源失败", error);
    }
  }
}
