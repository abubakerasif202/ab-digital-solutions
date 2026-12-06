import { expect, test } from "@playwright/test";
import { captureAnalytics, followPrimaryLink } from "./analytics-capture.mjs";

// With soft-navigation reporting a metric can arrive after the URL has changed again; its beacon must carry the
// path of the navigation it measured, not the page the visitor has moved on to.
test("web-vital beacons carry the path of the navigation they measured", async ({ page }) => {
  const { events } = await captureAnalytics(page);
  const vitals = () => events.filter((event) => event.event_name === "web_vital");
  await page.route("**/api/contact", (route) => route.fulfill({ json: { ok: true } }));
  await page.route("**/va.vercel-scripts.com/**", (route) => route.fulfill({ status: 200, body: "" }));
  // The site's documented monitoring hook sees every metric just before its beacon is sent.
  await page.addInitScript(() => {
    window.__metrics = [];
    window.reportWebVitals = (metric) => window.__metrics.push({ name: metric.name, url: metric.navigationURL ?? null });
  });

  await page.goto("/services");
  const softNavigation = await page.evaluate(() => PerformanceObserver.supportedEntryTypes.includes("soft-navigation"));
  await page.locator("main h1").first().click(); // a trusted interaction finalises LCP and gives INP an entry
  await followPrimaryLink(page, "Work");
  await page.waitForURL(/\/work$/);
  await page.locator("main h1").first().click();
  await followPrimaryLink(page, "Services");
  await page.waitForURL(/\/services$/);
  // Hiding the page flushes the remaining metrics.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(() => vitals().length).toBeGreaterThan(2);

  const metrics = await page.evaluate(() => window.__metrics);
  await expect.poll(() => vitals().length).toBe(metrics.length);
  const measured = metrics.map((m, i) => ({ name: m.name, measured: m.url ? new URL(m.url).pathname : null, sent: vitals()[i].path }));
  if (softNavigation) {
    expect(measured.some((m) => m.measured === "/work")).toBe(true); // a soft navigation was measured
  } else {
    // Without soft-navigation measurement every metric belongs to the document that was loaded.
    expect([...new Set(measured.map((m) => m.measured))]).toEqual(["/services"]);
    expect(vitals().map((v) => v.navigation_type)).not.toContain("soft-navigation");
  }
  for (const m of measured) if (m.measured) expect(m, m.name).toEqual({ ...m, sent: m.measured });
});
