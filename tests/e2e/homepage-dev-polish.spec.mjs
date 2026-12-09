import { expect, test } from "@playwright/test";

test("featured work leads with one full-width project, a pair, then a row of four", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const cards = page.locator(".home-work-card");
  const bounds = await Promise.all((await cards.all()).map(card => card.boundingBox()));
  expect(bounds).toHaveLength(7);
  expect(bounds[0].width).toBeGreaterThan(bounds[1].width * 1.5);
  expect(bounds[1].y).toBeGreaterThanOrEqual(bounds[0].y + bounds[0].height);
  expect(bounds[2].x).toBeGreaterThanOrEqual(bounds[1].x + bounds[1].width);
  expect(Math.abs(bounds[2].y - bounds[1].y)).toBeLessThanOrEqual(1);
  for (const index of [4, 5, 6]) {
    expect(bounds[index].x).toBeGreaterThanOrEqual(bounds[index - 1].x + bounds[index - 1].width);
    expect(Math.abs(bounds[index].y - bounds[3].y)).toBeLessThanOrEqual(1);
  }
});

test("featured artwork never overlaps its copy at split-layout widths", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const lead = page.locator(".home-work-card").first();
  for (const width of [768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const image = await lead.locator(".home-work-image").boundingBox();
    const copy = await lead.locator(".home-work-caption").boundingBox();
    // The lead stacks on narrow splits and sits side by side on wide ones; neither may overlap.
    const clear = image.y + image.height <= copy.y + 1 || image.x + image.width <= copy.x + 1;
    expect(clear, `artwork clear of copy at ${width}px`).toBe(true);
  }
});
