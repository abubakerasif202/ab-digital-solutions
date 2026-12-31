import { expect, test } from "@playwright/test";

test("featured work leads with three alternating wide and narrow pairs", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const cards = page.locator(".home-work-card");
  const bounds = await Promise.all((await cards.all()).map(card => card.boundingBox()));
  expect(bounds).toHaveLength(6);
  for (const index of [0, 2, 4]) {
    const [left, right] = bounds.slice(index, index + 2);
    expect(left.x + left.width).toBeLessThan(right.x);
    expect(left.y).toBeCloseTo(right.y);
    expect(left.height).toBeCloseTo(right.height);
    expect(left.width > right.width).toBe(index !== 2);
    for (const card of [cards.nth(index), cards.nth(index + 1)]) {
      const image = await card.locator(".home-work-image").boundingBox();
      const copy = await card.locator(".project-card-body").boundingBox();
      expect(image.y + image.height).toBeLessThanOrEqual(copy.y + 1);
    }
  }
});

test("featured artwork never overlaps its copy at split-layout widths", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const lead = page.locator(".home-work-card").first();
  for (const width of [768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const image = await lead.locator(".home-work-image").boundingBox();
    const copy = await lead.locator(".project-card-body").boundingBox();
    // The lead stacks on narrow splits and sits side by side on wide ones; neither may overlap.
    const clear = image.y + image.height <= copy.y + 1 || image.x + image.width <= copy.x + 1;
    expect(clear, `artwork clear of copy at ${width}px`).toBe(true);
  }
});
