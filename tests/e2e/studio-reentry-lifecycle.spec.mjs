import { test, expect } from "@playwright/test";
import { monogramUrl } from "../../app/studio/studio-assets.ts";

// Leaving the Studio must release its renderer. Each visit creates a new WebGLRenderer; a renderer that stays
// reachable keeps its WebGL2 context, its canvas and the whole removed Studio DOM subtree (Phase 4, T2).
// Measured from the heap through DevTools, with no page hooks, so the test itself retains nothing.
test.skip(({ browserName }) => browserName !== "chromium", "Heap snapshots require Chromium DevTools Protocol.");
test.beforeEach(async ({ page, baseURL }) => {
  if (!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname)) throw new Error("Studio QA must run locally.");
  await page.route("**/api/analytics", (route) => route.fulfill({ status: 204 }));
  await page.route("**/api/contact", (route) => route.fulfill({ status: 200, json: { ok: true } }));
  await page.route("**/va.vercel-scripts.com/**", (route) => route.fulfill({ status: 200, body: "" }));
});

async function enter(page) {
  await page.getByRole("button", { name: "Enter the Studio", exact: true }).click();
  await page.locator(".ab-spatial-canvas[data-warmup='done']").waitFor({ timeout: 120_000 });
  await page.getByRole("button", { name: "Skip intro" }).click({ timeout: 60_000 }).catch(() => {});
  await page.locator("[data-mode='explore']").waitFor({ timeout: 60_000 });
}

async function leaveAndReturn(page) {
  await page.getByRole("link", { name: "Back to website" }).click();
  await page.waitForURL(/\/$/);
  await page.waitForTimeout(1500);
  await page.getByRole("link", { name: "Virtual Studio", exact: true }).first().click();
  await enter(page);
}

/** Live instances of a DOM/WebGL class after a forced collection. */
async function reachable(cdp, constructor) {
  const group = "reentry-lifecycle";
  try {
    await cdp.send("HeapProfiler.collectGarbage");
    const { result } = await cdp.send("Runtime.evaluate", { expression: `${constructor}.prototype`, objectGroup: group });
    const { objects } = await cdp.send("Runtime.queryObjects", { prototypeObjectId: result.objectId, objectGroup: group });
    const { result: length } = await cdp.send("Runtime.callFunctionOn", { objectId: objects.objectId, functionDeclaration: "function () { return this.length; }", returnByValue: true, objectGroup: group });
    return length.value;
  } finally { await cdp.send("Runtime.releaseObjectGroup", { objectGroup: group }); }
}

async function domNodes(cdp) {
  await cdp.send("HeapProfiler.collectGarbage");
  const { metrics } = await cdp.send("Performance.getMetrics");
  return metrics.find((entry) => entry.name === "Nodes").value;
}

test("re-entering the Studio releases every previous renderer and its DOM", async ({ page }) => {
  test.setTimeout(600_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  const failures = [];
  page.on("pageerror", (error) => failures.push(error.message));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");

  await page.goto("/studio");
  await enter(page);
  await leaveAndReturn(page);
  const nodesAfterFirstReturn = await domNodes(cdp);
  await leaveAndReturn(page);
  await leaveAndReturn(page);

  // Only the current Studio renderer's context may remain, whatever the homepage created in between.
  expect(await reachable(cdp, "WebGL2RenderingContext")).toBe(1);
  // A retained Studio subtree is ~440 nodes per visit; a plateau allows layout noise only.
  expect(await domNodes(cdp) - nodesAfterFirstReturn).toBeLessThan(150);
  expect(failures).toEqual([]);
});

test("context loss, leaving mid-load and a failed load also release their renderers", async ({ page }) => {
  test.setTimeout(600_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  const failures = [];
  page.on("pageerror", (error) => failures.push(error.message));
  const cdp = await page.context().newCDPSession(page);
  // The failure path shows the site header instead of the Studio's own exit link.
  const back = () => page.locator("[data-mode]").getByRole("link", { name: "Back to website" }).or(page.getByRole("link", { name: "AB Web Studio home" }));
  const returnToStudio = async () => {
    await back().first().click();
    await page.waitForURL(/\/$/);
    await page.waitForTimeout(1500);
    await page.getByRole("link", { name: "Virtual Studio", exact: true }).first().click();
  };

  // A model that fails to load takes the failure path (first visit, before the loader caches it).
  let blocked = true;
  await page.route("**/ab-monogram.glb", (route) => (blocked ? route.abort() : route.continue()));
  await page.goto("/studio");
  await page.getByRole("button", { name: "Enter the Studio", exact: true }).click();
  await expect(page.locator("[data-mode]")).toHaveAttribute("data-mode", "failed", { timeout: 60_000 });
  blocked = false;

  // The retry control clears the failed loads and builds a new renderer; a real context loss then hands over
  // to the HTML failure path.
  await page.getByRole("button", { name: "Try 3D again" }).click();
  await page.locator(".ab-spatial-canvas[data-warmup='done']").waitFor({ timeout: 120_000 });
  await page.locator(".ab-spatial-canvas canvas").evaluate((canvas) => canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext());
  await expect(page.locator("[data-mode]")).toHaveAttribute("data-mode", "failed", { timeout: 30_000 });

  // Leave while the scene is still loading.
  await returnToStudio();
  await page.getByRole("button", { name: "Enter the Studio", exact: true }).click();
  await expect(page.locator(".ab-spatial-canvas canvas")).toHaveCount(1);

  await returnToStudio();
  await enter(page);
  // React logs the failed load, and Chrome's console keeps logged errors until the next full page load; that
  // error links back to the failed renderer through React's captured-error record. The Studio holds nothing else.
  await cdp.send("Runtime.discardConsoleEntries");
  expect(await reachable(cdp, "WebGL2RenderingContext")).toBe(1);
  // Only the blocked request's own loader error is expected; anything else (even about the same file) fails.
  const blockedLoad = `Could not load ${monogramUrl}: Failed to fetch`;
  expect(failures).toContain(blockedLoad);
  expect(failures.filter((message) => message !== blockedLoad)).toEqual([]);
});
