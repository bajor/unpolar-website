const { defineConfig } = require("@playwright/test");

const remote = process.env.PLAYGROUND_URL;
const webkit = { browserName: "webkit", launchOptions: process.env.WEBKIT_EXECUTABLE_PATH
  ? { executablePath: process.env.WEBKIT_EXECUTABLE_PATH } : {} };

module.exports = defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  forbidOnly: true,
  workers: 2,
  timeout: 120000,
  reporter: "list",
  use: {
    baseURL: remote || "http://127.0.0.1:8767",
    reducedMotion: "reduce",
    // The page picks its language from these, so the host cannot decide a test.
    locale: "en-US",
    timezoneId: "UTC",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium", viewport: { width: 1280, height: 900 } } },
    { name: "mobile-webkit", use: { ...webkit, viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3, isMobile: true, hasTouch: true } },
    { name: "small-webkit-dark", use: { ...webkit, viewport: { width: 320, height: 740 },
      deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "dark" } },
  ],
  webServer: remote ? undefined : {
    command: "python3 -m http.server 8767 --bind 127.0.0.1 --directory site",
    url: "http://127.0.0.1:8767",
  },
});
