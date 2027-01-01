import { expect, test } from "@playwright/test";

test("featured work leads with a tall catalogue beside two projects, then an even row of three", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const box = selector => page.locator(selector).boundingBox();
  const fresh = await box(".work-lead-card--fresh-stop");
  const mrk = await box(".work-lead-card--mrk-removals-adelaide");
  const tyres = await box(".work-lead-card--adelaide-wholesale-tyres");
  expect(fresh.x + fresh.width).toBeLessThan(mrk.x);
  expect(mrk.y + mrk.height).toBeLessThanOrEqual(tyres.y);
  expect(fresh.height).toBeGreaterThan(mrk.height);

  const cards = page.locator(".home-work-card");
  await expect(cards).toHaveCount(3);
  const bounds = await Promise.all((await cards.all()).map(card => card.boundingBox()));
  expect(bounds[1].y).toBeCloseTo(bounds[0].y);
  expect(bounds[2].width).toBeCloseTo(bounds[0].width);
  for (const card of await cards.all()) {
    const image = await card.locator(".home-work-image").boundingBox();
    const copy = await card.locator(".project-card-body").boundingBox();
    expect(image.y + image.height).toBeLessThanOrEqual(copy.y + 1);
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
