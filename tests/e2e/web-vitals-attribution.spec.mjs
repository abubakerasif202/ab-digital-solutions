import { expect, test } from "@playwright/test";

// With soft-navigation reporting a metric can arrive after the URL has changed again; its beacon must carry the
// path of the navigation it measured, not the page the visitor has moved on to.
test("web-vital beacons carry the path of the navigation they measured", async ({ page }) => {
  const beacons = [];
  await page.route("**/api/analytics", async (route) => {
    const body = route.request().postData();
    if (body) beacons.push(JSON.parse(body));
    await route.fulfill({ status: 204 });
  });
  await page.route("**/api/contact", (route) => route.fulfill({ json: { ok: true } }));
  await page.route("**/va.vercel-scripts.com/**", (route) => route.fulfill({ status: 200, body: "" }));
  // The site's documented monitoring hook sees every metric just before its beacon is sent.
  await page.addInitScript(() => {
    window.__metrics = [];
    window.reportWebVitals = (metric) => window.__metrics.push({ name: metric.name, url: metric.navigationURL ?? null });
  });

  await page.goto("/services");
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await page.locator("main h1").first().click(); // a trusted interaction finalises LCP and gives INP an entry
  await nav.getByRole("link", { name: "Work" }).click();
  await page.waitForURL(/\/work$/);
  await page.locator("main h1").first().click();
  await nav.getByRole("link", { name: "Services" }).click();
  await page.waitForURL(/\/services$/);
  // Hiding the page flushes the remaining metrics.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(() => beacons.filter((b) => b.event_name === "web_vital").length).toBeGreaterThan(2);

  const metrics = await page.evaluate(() => window.__metrics);
  const vitals = beacons.filter((b) => b.event_name === "web_vital");
  expect(vitals).toHaveLength(metrics.length);
  const measured = metrics.map((m, i) => ({ name: m.name, measured: m.url ? new URL(m.url).pathname : null, sent: vitals[i].path }));
  expect(measured.some((m) => m.measured === "/work")).toBe(true); // a soft navigation was measured
  for (const m of measured) if (m.measured) expect(m, m.name).toEqual({ ...m, sent: m.measured });
});
