import { beforeEach, describe, expect, it, vi } from "vitest";
import { relaunch } from "@tauri-apps/plugin-process";
import { openUrl } from "@tauri-apps/plugin-opener";
import { commands } from "@/services/cmds";
import { showError } from "@/services/errors";
import { checkForUpdates } from "@/services/updater";

const mocks = vi.hoisted(() => ({ closeResource: vi.fn(async () => {}) }));

vi.mock("@tauri-apps/api/core", () => ({
  Resource: class {
    close() {
      return mocks.closeResource();
    }
  },
}));
vi.mock("@tauri-apps/plugin-process", () => ({ relaunch: vi.fn() }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: vi.fn() }));
vi.mock("@/services/errors", () => ({ showError: vi.fn() }));
vi.mock("@/services/cmds", () => ({
  commands: {
    checkUpdate: vi.fn<typeof commands.checkUpdate>(),
    platform: vi.fn<typeof commands.platform>(),
    isMsiInstall: vi.fn<typeof commands.isMsiInstall>(),
    confirm: vi.fn<typeof commands.confirm>(),
    downloadUpdate: vi.fn<typeof commands.downloadUpdate>(),
    installPortableUpdate: vi.fn<typeof commands.installPortableUpdate>(),
  },
}));

const update = {
  rid: 42,
  version: "1.0.1",
  body: "release notes",
  url: "https://example.invalid/aurora-1.0.1-win-x64.exe",
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(commands.checkUpdate).mockResolvedValue(update);
  vi.mocked(commands.platform).mockResolvedValue("windows");
  vi.mocked(commands.isMsiInstall).mockResolvedValue(true);
  vi.mocked(commands.confirm).mockResolvedValue(false);
  vi.mocked(commands.downloadUpdate).mockResolvedValue(true);
  vi.mocked(commands.installPortableUpdate).mockResolvedValue(true);
  mocks.closeResource.mockResolvedValue();
});

describe("checkForUpdates", () => {
  it("does not prompt when no update exists", async () => {
    vi.mocked(commands.checkUpdate).mockResolvedValue(null);
    await checkForUpdates("1.0.0");
    expect(commands.confirm).not.toHaveBeenCalled();
  });

  it("logs check failures and offers the release page", async () => {
    const error = new Error("failed");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.mocked(commands.checkUpdate).mockRejectedValue(error);
    await checkForUpdates("1.0.0");
    expect(commands.confirm).not.toHaveBeenCalled();
    expect(showError).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(
      "检查更新失败",
      error,
      "https://github.com/GLZY200834610712/aurora/releases/latest",
    );
    expect(openUrl).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("asks for confirmation with a titled dialog and releases a declined resource", async () => {
    await checkForUpdates("1.0.0");
    expect(commands.confirm).toHaveBeenCalledWith(
      expect.stringContaining("v1.0.1"),
      { title: expect.stringContaining("v1.0.1"), readSeconds: 3 },
    );
    expect(commands.downloadUpdate).not.toHaveBeenCalled();
    expect(mocks.closeResource).toHaveBeenCalledOnce();
  });

  it("replaces a portable Windows build instead of installing an MSI", async () => {
    vi.mocked(commands.isMsiInstall).mockResolvedValue(false);
    vi.mocked(commands.confirm).mockResolvedValue(true);
    await checkForUpdates("1.0.0");
    expect(commands.installPortableUpdate).toHaveBeenCalledWith(update.url);
    expect(commands.downloadUpdate).not.toHaveBeenCalled();
    expect(openUrl).not.toHaveBeenCalled();
    expect(mocks.closeResource).toHaveBeenCalledOnce();
  });

  it.each(["windows", "macos"])(
    "downloads the installer on %s and relaunches only on macOS",
    async (platform) => {
      vi.mocked(commands.platform).mockResolvedValue(platform);
      vi.mocked(commands.confirm).mockResolvedValue(true);
      await checkForUpdates("1.0.0");
      expect(commands.downloadUpdate).toHaveBeenCalledWith(42);
      expect(commands.installPortableUpdate).not.toHaveBeenCalled();
      expect(relaunch).toHaveBeenCalledTimes(platform === "macos" ? 1 : 0);
      expect(mocks.closeResource).toHaveBeenCalledOnce();
    },
  );

  it("reports download or installation failures", async () => {
    const error = new Error("update failed");
    vi.mocked(commands.platform).mockResolvedValue("macos");
    vi.mocked(commands.confirm).mockResolvedValue(true);
    vi.mocked(commands.downloadUpdate).mockRejectedValue(error);
    await checkForUpdates("1.0.0");
    expect(showError).toHaveBeenCalledWith("Update failed:", error);
    expect(mocks.closeResource).toHaveBeenCalledOnce();
  });
});
