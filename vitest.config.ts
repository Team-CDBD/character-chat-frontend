import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  // Vitest/esbuild must use React's automatic JSX runtime.
  // This avoids `React is not defined` in TSX test files.
  esbuild: {
    jsx: "automatic",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    clearMocks: true,
    // Only run Vitest unit/component/integration tests.
    // Playwright specs are executed separately via `npm run test:e2e`.
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
