import { defineConfig } from "@playwright/test";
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
    browserName: "chromium",
    actionTimeout: 10000,
    navigationTimeout: 30000,
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
      args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
    },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
