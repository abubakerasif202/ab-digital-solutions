import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

const baseURL = process.env.QA_BASE_URL || "http://127.0.0.1:3100";
// Most specs do not intercept /api/analytics, and some submit forms, so a run against the live
// site would store test traffic as real events. Refuse unless the caller opts in for specs that
// route /api/analytics and /api/contact before navigating.
if (/(^|\.)abwebstudio\.com\.au$/i.test(new URL(baseURL).hostname) && process.env.QA_ALLOW_PRODUCTION !== "1") {
  throw new Error(
    `QA_BASE_URL ${baseURL} is the production site. The browser suite writes analytics events there. ` +
      "Use a local server (any deployment with ClickHouse credentials, including a Vercel preview, also stores events), " +
      "or set QA_ALLOW_PRODUCTION=1 only for specs that block /api/analytics and /api/contact before navigation.",
  );
}

// A device preset does not pick the engine on its own, so every project names it. Chromium's binary and
// switches must not reach the other engines.
const chromiumLaunch = {
  channel: "chromium",
  executablePath: process.env.CHROMIUM_PATH || (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
};
const project = (name, engine, device = {}) => ({
  name,
  metadata: { engine },
  use: { ...device, browserName: engine, launchOptions: engine === "chromium" ? chromiumLaunch : {} },
});
const allProjects = [
  project("chromium", "chromium"),
  project("firefox", "firefox", devices["Desktop Firefox"]),
  project("webkit", "webkit", devices["Desktop Safari"]),
  project("mobile-chromium", "chromium", devices["Pixel 7"]),
  project("mobile-webkit", "webkit", devices["iPhone 13"]),
];
// A plain run stays on desktop Chromium. QA_BROWSERS="all" or a comma list of project names widens it.
const wanted = (process.env.QA_BROWSERS || "chromium").split(",");

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.spec.mjs",
  timeout: 180000,
  expect: { timeout: 10000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["json", { outputFile: `${process.env.QA_OUT || "qa/virtual-studio"}/playwright-results.json` }]],
  outputDir: process.env.QA_TEST_RESULTS || "test-results/virtual-studio",
  use: {
    baseURL,
    // Only for a local TLS proxy with a throwaway certificate, so the production CSP can stay as it is.
    ignoreHTTPSErrors: process.env.QA_IGNORE_HTTPS_ERRORS === "1" && ["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname),
    actionTimeout: 10000,
    navigationTimeout: 30000,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: allProjects.filter(({ name }) => wanted.includes("all") || wanted.includes(name)),
});
