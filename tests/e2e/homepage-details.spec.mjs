import { expect, test } from "@playwright/test";

test("home header keeps the wordmark, menu and project link inside a 320px viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 820 });
  await page.goto("/");
  const header = page.getByRole("banner");
  const menu = header.getByRole("button", { name: "Open menu" });
  const projectLink = header.getByRole("link", { name: "Get a free quote" });
  await expect(menu).toBeVisible();
  await expect(projectLink).toHaveAttribute("href", "#project-enquiry");
  expect(await header.evaluate(async element => {
    await document.fonts.ready;
    const wordmark = element.querySelector(".brand-lockup").getBoundingClientRect();
    const menu = element.querySelector(".menu-toggle").getBoundingClientRect();
    const project = element.querySelector(".header-project-cta").getBoundingClientRect();
    const row = element.querySelector(".nav-wrap--home").getBoundingClientRect();
    return wordmark.left >= row.left && wordmark.right <= project.left && project.right <= menu.left
      && menu.right <= row.right && menu.width >= 44 && menu.height >= 44 && project.height >= 44;
  })).toBe(true);
});

test.describe("static homepage header", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 820 } });

  test("keeps navigation on a compact second row without JavaScript", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    const nav = header.getByRole("navigation", { name: "Primary navigation" });
    await expect(nav.getByRole("link", { name: "Work", exact: true })).toBeVisible();
    await expect(header.getByRole("button", { name: "Open menu" })).toHaveCount(0);
    expect(await header.evaluate(element => {
      const nav = element.querySelector(".site-nav").getBoundingClientRect();
      const cta = element.querySelector(".header-project-cta").getBoundingClientRect();
      const brand = element.querySelector(".brand").getBoundingClientRect();
      return nav.top >= Math.max(brand.bottom, cta.bottom) && nav.left >= 0 && nav.right <= innerWidth
        && [...element.querySelectorAll(".site-nav a")].filter(link => link.getClientRects().length).every(link => {
          const bounds = link.getBoundingClientRect();
          return bounds.left >= nav.left && bounds.right <= nav.right && bounds.height >= 44;
        });
    })).toBe(true);
  });

  test("keeps all service links available without JavaScript", async ({ page }) => {
    await page.goto("/#services");
    const services = page.locator("#services");
    await expect(services.getByRole("button")).toHaveCount(0);
    for (const slug of ["web-design-sydney", "branding-content", "ecommerce-website-development", "custom-software-business-systems", "seo-local-visibility", "digital-marketing", "website-maintenance"]) {
      await expect(services.locator(`a[href="/services/${slug}"]`)).toBeVisible();
    }
  });
});

for (const width of [390, 720]) {
  test(`six case-study cards show sharp unfiltered captures at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const cards = page.locator("#work .home-work-card");
    await expect(page.locator("#work .work-lead-card")).toHaveCount(3);
    await expect(cards).toHaveCount(3);
    for (const card of await cards.all()) {
      await card.scrollIntoViewIfNeeded();
      const image = card.locator(".home-work-image img");
      await expect.poll(() => image.evaluate((element) => element.naturalWidth >= element.clientWidth)).toBe(true);
      const aspectError = await image.evaluate((element) => Math.abs(element.naturalWidth / element.naturalHeight - element.clientWidth / element.clientHeight));
      expect(aspectError).toBeLessThan(0.02);
      await expect(image).toHaveCSS("filter", "none");
    }
  });
}
