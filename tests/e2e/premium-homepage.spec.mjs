import { expect, test } from "@playwright/test";

const featuredHomeSlugs = [
  "milestone-renovate",
  "247-inventory-system",
  "on-call-trailers",
  "pept-up-labs",
  "wild-pest-solutions",
  "fresh-stop",
  "mrk-removals-adelaide",
];
const mobileGallerySlugs = ["hf-removals-adelaide", "zq-removals", "mrk-removals-adelaide", "wild-pest-solutions", "pept-up-labs", "on-call-trailers"];

test("homepage presents the studio offer, founder and selected client work", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator(".folio-hero");
  await expect(hero.getByRole("heading", { level: 1 })).toHaveText("Custom websites, online stores and AI apps.");
  await expect(hero.getByText("Starter websites from $500 AUD", { exact: true })).toHaveCount(0);
  await expect(page.locator("#services").getByText("Starter websites for small businesses from $500 AUD, with tailored solutions for custom websites, e-commerce and advanced business systems.", { exact: true })).toBeVisible();
  await expect(hero.getByRole("link", { name: "Start your project" })).toHaveAttribute("href", "#contact");
  await expect(hero.getByRole("link", { name: "Explore case studies" })).toHaveAttribute("href", "#work");
  const founder = page.locator("#about");
  await expect(founder.getByText("Abubakar Asif", { exact: true })).toBeVisible();
  await expect(founder.getByRole("link", { name: "Meet the studio" })).toHaveAttribute("href", "/about");
  const portrait = founder.getByRole("img", { name: "Abubakar Asif in a black suit" });
  // An instant scroll: WebKit left the page where it was for scrollIntoViewIfNeeded under smooth scrolling.
  await expect.poll(() => portrait.evaluate((image) => {
    image.scrollIntoView({ block: "center", behavior: "instant" });
    return image.naturalWidth;
  })).toBeGreaterThan(0);
  expect((await portrait.boundingBox()).height).toBeGreaterThan(100);
  const work = page.locator("#work");
  for (const slug of featuredHomeSlugs) {
    await expect(work.locator(`a[href="/work/${slug}"]`)).toHaveCount(1);
  }
});

for (const slug of mobileGallerySlugs) {
  test(`${slug} documents the business challenge and shows a mobile capture`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/work/${slug}`);
    await expect(page.getByRole("heading", { name: "The brief" })).toBeVisible();
    const mobile = page.locator('.gr-cs-gallery img[src*="-mobile.webp"]');
    await mobile.scrollIntoViewIfNeeded();
    await expect.poll(() => mobile.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByRole("link", { name: /(?:visit|view) live website/i }).first()).toHaveAttribute("href", /^https:\/\//);
  });
}
