import { expect, test } from "@playwright/test";

for (const reducedMotion of ["no-preference", "reduce"]) {
  test(`the monogram leaves the first paint interactive with ${reducedMotion}`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fast, custom websites engineered for Australian leaders.");
    await expect(page.locator(".folio-hero").getByRole("link", { name: "Start your project" })).toBeVisible();
    await expect(page.locator(".folio-hero").getByRole("link", { name: "Explore case studies" })).toBeVisible();
    await expect(page.locator(".nav-wrap--home .brand-monogram-image")).toBeVisible();
    await expect(page.locator(".brand-intro")).toHaveCount(0);
    const animation = await page.locator(".folio-hero-copy").evaluate((copy) => getComputedStyle(copy).animationName);
    expect(animation).toBe(reducedMotion === "reduce" ? "none" : "folio-arrive");
    await context.close();
  });
}
