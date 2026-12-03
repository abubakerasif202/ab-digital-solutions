import { expect, test } from "@playwright/test";

test("the mobile service breadcrumb keeps its height across web font swap", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 823 });
  let releaseFonts;
  const fontsReady = new Promise(resolve => { releaseFonts = resolve; });
  await page.route("**/*.woff2", async route => {
    await fontsReady;
    await route.continue();
  });

  try {
    await page.goto("/services/web-design-sydney", { waitUntil: "domcontentloaded" });
    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb.getByText("Web Design Sydney", { exact: true })).toBeVisible();
    const heightBefore = await breadcrumb.evaluate(element => element.offsetHeight);
    releaseFonts();
    await page.evaluate(() => document.fonts.ready);
    const heightAfter = await breadcrumb.evaluate(element => element.offsetHeight);
    expect(heightAfter).toBe(heightBefore);
  } finally {
    releaseFonts();
  }
});
