import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (route) => route.abort());
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("feature chips display distinct decoded screens even with reduced motion", async ({ page }) => {
  await page.goto("/experience", { waitUntil: "networkidle" });
  const sources = new Set();
  for (const card of await page.locator("[data-showcase]").all()) {
    const preview = card.locator("[data-mode] img").first();
    for (const chip of await card.locator("button[aria-pressed]").all()) {
      await chip.click();
      await expect(chip).toHaveAttribute("aria-pressed", "true");
      await preview.scrollIntoViewIfNeeded();
      await preview.evaluate((img) => img.decode());
      sources.add(await preview.getAttribute("src"));
    }
  }
  expect(sources.size).toBe(10);
});

test("VANTA close-ups retain the selected colour and use actual photographs", async ({ page }) => {
  await page.goto("/demo/vanta", { waitUntil: "networkidle" });
  await page.getByTestId("search-input").first().fill("Slate Keyboard");
  await page.locator('[data-testid^="product-card-"]').filter({ hasText: "Slate Keyboard" }).first().click();
  const image = page.getByTestId("detail-stage").locator("img");
  const sources = new Set();
  for (const colour of ["graphite", "silver", "bone"]) {
    await page.getByTestId("variant-" + colour).click();
    for (const [base, crop] of [["front", "angle"], ["profile", "detail"]]) {
      await page.getByTestId("view-" + base).click();
      const src = await image.getAttribute("src");
      sources.add(src);
      await page.getByTestId("view-" + crop).click();
      await expect(image).toHaveAttribute("src", src);
      await expect(image).toHaveAttribute("alt", new RegExp(colour + ".*close-up", "i"));
      await image.evaluate((img) => img.decode());
    }
  }
  expect(sources.size).toBe(6);
});
