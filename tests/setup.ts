import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach, beforeAll } from "vitest";
import { cleanup } from "@testing-library/react";
import { server } from "../mocks/server";

// jsdom의 fetch는 상대 URL을 못 쓰므로 테스트에서는 절대 주소를 씁니다.
process.env.NEXT_PUBLIC_API_BASE_URL = "http://localhost:3000";

// jsdom에는 ResizeObserver가 없습니다 (가상 리스트/자동 스크롤이 사용).
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

// jsdom은 레이아웃이 없어 요소 크기가 0입니다. 가상 리스트는 크기 0이면 아무것도 그리지 않으므로 고정 크기를 줍니다.
Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => 700 });
Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get: () => 430 });
Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 700 });
Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 430 });
HTMLElement.prototype.getBoundingClientRect = () =>
  ({ width: 430, height: 700, top: 0, left: 0, right: 430, bottom: 700, x: 0, y: 0, toJSON() {} }) as DOMRect;

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
