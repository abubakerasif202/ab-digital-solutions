import { expect, test } from "@playwright/test";

test("featured work leads with one case study and fills the desktop grid", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const cards = page.locator(".home-work-card");
  const bounds = await Promise.all((await cards.all()).map(card => card.boundingBox()));
  expect(bounds[0].width).toBeGreaterThan(bounds[1].width * 2);
  for (let index = 1; index < bounds.length; index += 3) {
    expect(bounds.slice(index, index + 3).map(card => card.y)).toEqual(Array(3).fill(bounds[index].y));
  }
});

test("featured artwork never overlaps its copy at split-layout widths", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const lead = page.locator(".home-work-card").first();
  for (const width of [768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const image = await lead.locator(".home-work-image").boundingBox();
    const copy = await lead.locator(".home-work-copy").boundingBox();
    expect(image.x + image.width, `artwork edge at ${width}px`).toBeLessThanOrEqual(copy.x + 1);
  }
});
