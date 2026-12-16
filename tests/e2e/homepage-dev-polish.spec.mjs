import { expect, test } from "@playwright/test";

test("featured work leads with three alternating spreads then two image-first pairs", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const cards = page.locator(".home-work-card");
  const bounds = await Promise.all((await cards.all()).map(card => card.boundingBox()));
  expect(bounds).toHaveLength(7);
  for (const index of [0, 1, 2]) {
    expect(bounds[index].width).toBeGreaterThan(bounds[3].width * 1.5);
    const image = await cards.nth(index).locator(".home-work-image").boundingBox();
    const copy = await cards.nth(index).locator(".home-work-caption").boundingBox();
    expect(image.x < copy.x).toBe(index !== 1);
  }
  for (const index of [3, 5]) {
    expect(bounds[index + 1].x).toBeGreaterThan(bounds[index].x);
    expect(bounds[index + 1].y).toBeCloseTo(bounds[index].y);
    expect(bounds[index + 1].height).toBeCloseTo(bounds[index].height);
    const image = await cards.nth(index).locator(".home-work-image").boundingBox();
    expect(image.width / image.height).toBeCloseTo(1.6);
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
