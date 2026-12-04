import { expect, test } from "@playwright/test";

// next/web-vitals re-registers every metric observer whenever the reporter's function identity changes, adding
// window listeners web-vitals never removes and reporting the same metrics again. Client navigations must not.
async function windowListeners(cdp) {
  const { result } = await cdp.send("Runtime.evaluate", { expression: "window", objectGroup: "listeners" });
  const { listeners } = await cdp.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
  await cdp.send("Runtime.releaseObjectGroup", { objectGroup: "listeners" });
  return listeners.length;
}

test("client navigations do not register web-vitals reporters again", async ({ page }) => {
  await page.route("**/api/analytics", (route) => route.fulfill({ status: 204 }));
  await page.route("**/api/contact", (route) => route.fulfill({ json: { ok: true } }));
  await page.route("**/va.vercel-scripts.com/**", (route) => route.fulfill({ status: 200, body: "" }));
  const cdp = await page.context().newCDPSession(page);
  await page.goto("/services");
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  const roundTrip = async () => {
    await nav.getByRole("link", { name: "Work" }).click();
    await page.waitForURL(/\/work$/);
    await nav.getByRole("link", { name: "Services" }).click();
    await page.waitForURL(/\/services$/);
  };
  await roundTrip();
  const settled = await windowListeners(cdp);
  for (let trip = 0; trip < 3; trip++) await roundTrip();
  // web-vitals removes its one-shot LCP input listeners after the first interaction, so the count may drop.
  expect(await windowListeners(cdp)).toBeLessThanOrEqual(settled);
});
