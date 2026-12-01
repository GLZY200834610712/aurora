use std::sync::Arc;

use anyhow::anyhow;
use serde::Serialize;
use specta::Type;
use tauri::{Emitter, Manager, State, webview::Webview, window::Window};
use tauri_plugin_updater::UpdaterExt;
use tokio::{
    sync::Mutex,
    task::{AbortHandle, JoinHandle},
};

use crate::app::window::prepare_exit;
use crate::commands::CommandsResult;

#[derive(Default)]
pub struct DownloadState(Arc<Mutex<Option<AbortHandle>>>);

#[derive(Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    rid: u32,
    version: String,
    body: Option<String>,
    url: String,
}

/// MSI 安装器写入注册表标记，便携程序不写入。
#[uxs_commands::command]
pub fn is_msi_install(app: tauri::AppHandle) -> Option<bool> {
    #[cfg(target_os = "windows")]
    {
        use winreg::{RegKey, enums::HKEY_CURRENT_USER};

        let msi = &crate::app::config::CONFIG.msi;
        Some(
            RegKey::predef(HKEY_CURRENT_USER)
                .open_subkey(&msi.keys[&app.config().identifier])
                .and_then(|key| key.get_value::<u32, _>(&msi.value_name))
                .is_ok_and(|value| value == msi.value),
        )
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = app;
        None
    }
}

/// 检查更新并将 updater 资源 ID 显式交给前端后续下载或释放。
#[uxs_commands::command]
pub async fn check_update(webview: Webview) -> CommandsResult<Option<UpdateInfo>> {
    let update = webview
        .updater_builder()
        .build()
        .map_err(|error| anyhow!(error.to_string()))?
        .check()
        .await
        .map_err(|error| anyhow!(error.to_string()))?;

    Ok(update.map(|update| {
        let version = update.version.clone();
        let body = update.body.clone();
        let url = update.download_url.to_string();
        let rid = webview.resources_table().add(update);
        UpdateInfo {
            rid,
            version,
            body,
            url,
        }
    }))
}

/// 下载并安装签名更新包；取消命令会中止正在读取的 HTTP 流。
/// 安装完成返回 true，下载取消返回 false；失败返回错误。
#[uxs_commands::command]
pub async fn download_update(
    webview: Webview,
    window: Window,
    state: State<'_, DownloadState>,
    rid: u32,
) -> CommandsResult<bool> {
    let update = webview
        .resources_table()
        .get::<tauri_plugin_updater::Update>(rid)?;
    let update = (*update).clone();
    let downloads = state.0.clone();
    let task_downloads = downloads.clone();
    let mut active = downloads.lock().await;
    if active.is_some() {
        return Err(anyhow!("更新下载已在进行中").into());
    }
    let mask = window
        .get_webview("mask")
        .ok_or_else(|| anyhow!("未找到遮罩 Webview"))?;
    mask.show()?;
    mask.emit_to("mask", "update-download-start", ())?;

    let download_window = window.clone();
    let task = tokio::spawn(async move {
        let mut downloaded = 0_u64;
        let bytes = update
            .download(
                |chunk_length, total| {
                    downloaded += chunk_length as u64;
                    let _ = download_window.emit_to(
                        "mask",
                        "update-download-progress",
                        serde_json::json!({ "downloaded": downloaded, "total": total }),
                    );
                },
                || {},
            )
            .await
            .map_err(|error| anyhow!(error.to_string()))?;

        task_downloads.lock().await.take();
        prepare_exit(&download_window).await;
        if let Err(error) = update.install(&bytes) {
            let _ = download_window.emit_to("mask", "close-cancelled", ());
            return Err(anyhow!(error.to_string()));
        }
        Ok(())
    });
    *active = Some(task.abort_handle());
    drop(active);

    match finish_download(task, &downloads).await {
        Ok(installed) => Ok(installed),
        Err(error) => {
            let _ = window.emit_to("mask", "update-download-failed", ());
            Err(error.into())
        }
    }
}

async fn finish_download(
    task: JoinHandle<anyhow::Result<()>>,
    downloads: &Mutex<Option<AbortHandle>>,
) -> anyhow::Result<bool> {
    let task_id = task.id();
    let result = task.await;
    let mut active = downloads.lock().await;
    // Cancellation frees the slot before this join finishes; a newer download may already own it.
    if active
        .as_ref()
        .is_some_and(|download| download.id() == task_id)
    {
        active.take();
    }
    match result {
        Ok(result) => result.map(|()| true),
        Err(error) if error.is_cancelled() => Ok(false),
        Err(error) => Err(anyhow!(error)),
    }
}

/// 取消仍处于下载阶段的更新任务；进入安装阶段后返回 false。
#[uxs_commands::command(webview = "mask")]
pub async fn cancel_update_download(state: State<'_, DownloadState>) -> CommandsResult<bool> {
    let Some(download) = state.0.lock().await.take() else {
        return Ok(false);
    };
    download.abort();
    Ok(true)
}


/// 便携版自更新：下载新的可执行文件，退出后由脚本替换原文件并重启。
///
/// 便携版没有安装器，updater 无法直接安装，因此复用遮罩上的下载进度界面，
/// 把新文件放到临时目录，再交给一个等待退出的批处理替换 current_exe。
#[uxs_commands::command]
pub async fn install_portable_update(
    app: tauri::AppHandle,
    window: Window,
    url: String,
) -> CommandsResult<bool> {
    let mask = window
        .get_webview("mask")
        .ok_or_else(|| anyhow!("未找到遮罩 Webview"))?;
    mask.show()?;
    mask.emit_to("mask", "update-download-start", ())?;

    let download_window = window.clone();
    let result = download_and_schedule(&url, &download_window).await;
    if let Err(error) = result {
        let _ = window.emit_to("mask", "update-download-failed", ());
        return Err(error.into());
    }

    prepare_exit(&window).await;
    app.exit(0);
    Ok(true)
}

/// 下载便携版到临时目录并启动替换脚本。
async fn download_and_schedule(url: &str, window: &Window) -> anyhow::Result<()> {
    use std::io::Write;

    let response = reqwest::Client::new()
        .get(url)
        .send()
        .await
        .map_err(|error| anyhow!(error.to_string()))?
        .error_for_status()
        .map_err(|error| anyhow!(error.to_string()))?;
    let total = response.content_length();
    let mut downloaded = 0_u64;

    let target = std::env::current_exe()?;
    let temp = std::env::temp_dir().join(format!(
        "aurora-update-{}.exe",
        std::process::id()
    ));
    let mut file = std::fs::File::create(&temp)?;
    let mut stream = response;
    while let Some(chunk) = stream
        .chunk()
        .await
        .map_err(|error| anyhow!(error.to_string()))?
    {
        file.write_all(&chunk)?;
        downloaded += chunk.len() as u64;
        let _ = window.emit_to(
            "mask",
            "update-download-progress",
            serde_json::json!({ "downloaded": downloaded, "total": total }),
        );
    }
    file.flush()?;
    drop(file);

    let script = std::env::temp_dir().join(format!("aurora-update-{}.cmd", std::process::id()));
    let body = format!(
        "@echo off\r\ntimeout /t 2 /nobreak >NUL\r\n:wait\r\nmove /Y \"{}\" \"{}\" >NUL 2>&1\r\nif errorlevel 1 (timeout /t 1 /nobreak >NUL & goto wait)\r\nstart \"\" \"{}\"\r\ndel \"%~f0\"\r\n",
        temp.display(),
        target.display(),
        target.display()
    );
    std::fs::write(&script, body)?;

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        std::process::Command::new("cmd")
            .arg("/C")
            .arg(&script)
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()?;
    }
    Ok(())
}

#[cfg(test)]
#[path = "../../tests/unit/commands/updater.rs"]
mod tests;
