import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const hasEdge = [process.env["PROGRAMFILES(X86)"], process.env.PROGRAMFILES, process.env.LOCALAPPDATA].some(
  (root) => root && existsSync(`${root}/Microsoft/Edge/Application/msedge.exe`),
);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 2,
  timeout: 30_000,
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
  ],
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
    headless: false,
    screenshot: "only-on-failure",
    launchOptions: {
      slowMo: 800,
    },
    viewport: { width: 1440, height: 900 },
  },
  projects: [
    {
      name: "chrome",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chrome",
      },
    },
    // Firefox și Edge rulează doar testul de compatibilitate.
    { name: "firefox", grep: /TC-01/, use: { ...devices["Desktop Firefox"] } },
    ...(hasEdge ? [{ name: "edge", grep: /TC-01/, use: { ...devices["Desktop Edge"], channel: "msedge" } }] : []),
  ],
  webServer: {
    command: "npm run dev -- --port 5173",
    url: "http://localhost:5173",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
