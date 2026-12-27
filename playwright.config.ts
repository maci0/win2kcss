import { defineConfig, devices } from "@playwright/test";

/** `--hide-scrollbars` would hide what the library draws. */
const chromium = {
  ...devices["Desktop Chrome"],
  launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] },
};

/** Real zoom: Playwright's own scale factor skips the pixel snapping under test. */
const zoomed = (scale: number) => ({
  viewport: null,
  launchOptions: {
    ignoreDefaultArgs: ["--hide-scrollbars"],
    args: [`--force-device-scale-factor=${scale}`, "--window-size=1520,1500"],
  },
});

export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  outputDir: `test-results/${process.env.TEST_PART ?? "all"}`,
  snapshotPathTemplate: "tests/baselines/{projectName}/{arg}{ext}",
  fullyParallel: true,
  workers: Number(process.env.PLAYWRIGHT_WORKERS) || 2,
  timeout: 20_000,
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  expect: {
    timeout: 10_000, // WebKit takes seconds for the whole sheet
    toHaveScreenshot: { maxDiffPixelRatio: 0.0005, animations: "disabled", caret: "hide", scale: "device" },
  },
  use: { trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: chromium },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"], deviceScaleFactor: 1 } },
    {
      name: "chromium-125",
      use: zoomed(1.25),
      testMatch: ["visual.spec.ts", "pixels.spec.ts"],
      grep: /zoom|components/,
    },
    {
      name: "chromium-150",
      use: zoomed(1.5),
      testMatch: ["visual.spec.ts", "pixels.spec.ts"],
      grep: /zoom|components/,
    },
  ],
});
