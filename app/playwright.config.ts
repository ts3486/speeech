import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);
const SERVER_PORT = Number(process.env.SERVER_PORT ?? 4000);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "on-first-retry",
    video: "retain-on-failure"
  },
  webServer: [
    {
      command: "pnpm --dir ../server dev:test",
      port: SERVER_PORT,
      reuseExistingServer: !process.env.CI,
      env: {
        PORT: SERVER_PORT.toString(),
        DATABASE_URL: process.env.DATABASE_URL ?? "file:./tmp/dev.db",
        USE_MOCK_AZURE: "true",
        USE_MOCK_LLM: "true"
      }
    },
    {
      command: `pnpm dev -- --port ${PORT}`,
      port: PORT,
      reuseExistingServer: !process.env.CI,
      env: {
        NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME ?? "SpeakRate",
        USE_MOCK_AZURE: "true",
        USE_MOCK_LLM: "true"
      }
    }
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    }
  ]
});
