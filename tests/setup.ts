import { vi } from "vitest";

class ResizeObserverMock {
  observe() {}
  disconnect() {}
}

vi.stubGlobal("ResizeObserver", ResizeObserverMock);

// 填写流程默认按平台节奏等待；单元测试关闭等待，避免拖慢或卡住假定时器。
(globalThis as { __UXS_FILL_SETTLE_MS__?: number }).__UXS_FILL_SETTLE_MS__ = 0;
