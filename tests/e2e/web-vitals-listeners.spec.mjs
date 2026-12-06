import { expect, test } from "@playwright/test";
import { followPrimaryLink } from "./analytics-capture.mjs";

// next/web-vitals re-registers every metric observer whenever the reporter's function identity changes, adding
// window listeners web-vitals never removes and reporting the same metrics again. Client navigations must not.
async function windowListeners(cdp) {
  const { result } = await cdp.send("Runtime.evaluate", { expression: "window", objectGroup: "listeners" });
  const { listeners } = await cdp.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
  await cdp.send("Runtime.releaseObjectGroup", { objectGroup: "listeners" });
  return listeners.length;
}

test("client navigations do not register web-vitals reporters again", async ({ page, browser }) => {
  await page.route("**/api/analytics", (route) => route.fulfill({ status: 204 }));
  await page.route("**/api/contact", (route) => route.fulfill({ json: { ok: true } }));
  await page.route("**/va.vercel-scripts.com/**", (route) => route.fulfill({ status: 200, body: "" }));
  await page.addInitScript(() => {
    window.__metrics = [];
    window.reportWebVitals = (metric) => window.__metrics.push(`${metric.name}:${metric.navigationType}`);
  });
  // Listing a window's listeners needs the DevTools protocol, which only Chromium offers.
  const cdp = await page.context().newCDPSession(page).catch(() => null);
  if (!cdp) expect(browser.browserType().name()).not.toBe("chromium");
  await page.goto("/services");
  const roundTrip = async () => {
    await followPrimaryLink(page, "Work");
    await page.waitForURL(/\/work$/);
    await followPrimaryLink(page, "Services");
    await page.waitForURL(/\/services$/);
  };
  await roundTrip();
  if (!cdp) {
    // The visible effect of registering again: the document's one-off metrics are reported again.
    for (let trip = 0; trip < 3; trip++) await roundTrip();
    const reports = await page.evaluate(() => window.__metrics);
    expect(reports.filter((report) => report === "TTFB:navigate")).toHaveLength(1);
    expect(reports.filter((report) => report === "FCP:navigate")).toHaveLength(1);
    return;
  }
  const settled = await windowListeners(cdp);
  for (let trip = 0; trip < 3; trip++) await roundTrip();
  // web-vitals removes its one-shot LCP input listeners after the first interaction, so the count may drop.
  expect(await windowListeners(cdp)).toBeLessThanOrEqual(settled);
});
