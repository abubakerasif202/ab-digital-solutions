import { expect, test } from "@playwright/test";

test("featured work leads with an asymmetric pair and preserves seven projects", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const cards = page.locator(".home-work-card");
  const bounds = await Promise.all((await cards.all()).map(card => card.boundingBox()));
  expect(bounds).toHaveLength(7);
  expect(bounds[0].width).toBeGreaterThan(bounds[1].width * 1.5);
  expect(bounds[0].x + bounds[0].width).toBeLessThan(bounds[1].x);
  expect(bounds[0].y).toBeLessThan(bounds[1].y);
  expect(bounds[5].x).toBeGreaterThan(bounds[4].x);
  expect(bounds[6].x).toBeGreaterThan(bounds[5].x);
});

test("featured artwork never overlaps its copy at split-layout widths", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const lead = page.locator(".home-work-card").first();
  for (const width of [768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const image = await lead.locator(".home-work-image").boundingBox();
    const copy = await lead.locator(".home-work-caption").boundingBox();
    expect(image.y + image.height, `artwork edge at ${width}px`).toBeLessThanOrEqual(copy.y + 1);
  }
});
