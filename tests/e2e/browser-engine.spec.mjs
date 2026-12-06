import { expect, test } from "@playwright/test";

// Proves each project drives the engine it claims, from what the engine can do rather than its user agent.
test("the project runs on its declared browser engine", async ({ browser, page }, testInfo) => {
  const { engine } = testInfo.project.metadata;
  expect(browser.browserType().name()).toBe(engine);
  const detected = await page.evaluate(() => {
    if (CSS.supports("-moz-orient", "inline")) return "firefox";
    return PerformanceObserver.supportedEntryTypes.includes("long-animation-frame") ? "chromium" : "webkit";
  });
  expect(detected).toBe(engine);
});
