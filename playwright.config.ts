import { defineConfig, devices } from "@playwright/test";

// CI에서는 실제 배포와 같은 빌드(next build + start)로, 로컬에서는 dev 서버로 돌립니다.
const command = process.env.CI
  ? "npm run build && npm run start -- --hostname 127.0.0.1 --port 3000"
  : "npm run dev -- --hostname 127.0.0.1 --port 3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:3000", trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command,
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    // /slow 시나리오(응답 무음)를 빨리 확인하기 위한 idle timeout
    env: { NEXT_PUBLIC_CHAT_IDLE_TIMEOUT_MS: "2000" },
  },
});
