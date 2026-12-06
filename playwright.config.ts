import { defineConfig, devices } from "@playwright/test";

// PLAYWRIGHT_PORT: test on another port when 3000 is taken (e.g. a server running with a real model key).
const port = Number(process.env.PLAYWRIGHT_PORT ?? 3000);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    // Every test starts as a returning visitor, past the first-visit opening screen
    // (lib/ui/intro.ts); tests/e2e/checkpoint4.spec.ts clears it to test that screen.
    storageState: { cookies: [], origins: [{ origin: baseURL, localStorage: [{ name: "bsproof.seen_intro", value: "1" }] }] },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    // The Scan screen's camera: Chromium's fake device, permission granted without a prompt.
    permissions: ["camera"],
    launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] },
  },
  projects: [
    {
      // A desktop browser just below the PC breakpoint (1024 px, lib/ui/waitlist.ts): the phone
      // screens with a mouse. The PC layout is tested at 1280 px in checkpoint5.spec.ts.
      name: "desktop-chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1000, height: 720 } },
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: {
    command: `npm run start -- --hostname 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // The tests have no Supabase project, so the photo sign-in gate is off (docs/APP.md §7).
    env: { SCAN_REQUIRE_SIGN_IN: "0" },
  },
});
