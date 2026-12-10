import { expect, test } from "@playwright/test";

test("mobile homepage protects hero legibility, menu focus, work and contact order", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const hero = page.locator(".folio-hero");
  const heading = await hero.getByRole("heading", { level: 1 }).boundingBox();
  const art = await hero.locator("figure").boundingBox();
  expect(heading.y + heading.height).toBeLessThan(art.y);
  for (const link of await hero.locator(".folio-hero-actions a").all()) {
    await expect(link).toBeInViewport({ ratio: 1 });
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }

  const toggle = page.locator(".menu-toggle");
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await hero.getByRole("link", { name: "Explore case studies" }).click();
  await expect(page.locator("#work")).toBeFocused();
  await expect(toggle).toBeInViewport({ ratio: 1 });
  const scrollBeforeMenu = await page.evaluate(() => window.scrollY);
  const menuTarget = await toggle.boundingBox();
  // A tap on the sticky header does not scroll the document to expose the toggle.
  await page.mouse.click(menuTarget.x + menuTarget.width / 2, menuTarget.y + menuTarget.height / 2);
  await expect(nav.getByRole("link", { name: "Work", exact: true })).toHaveAttribute("aria-current", "location");
  await expect(nav.getByRole("link", { name: "Work", exact: true })).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollBeforeMenu);
  await expect(page.locator("body")).toHaveCSS("overflow-y", "hidden");
  await page.keyboard.press("Shift+Tab");
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(nav.locator(".nav-phone")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.press("Enter");
  await nav.getByRole("link", { name: "Process" }).click();
  await expect(page).toHaveURL(/#process$/);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  const work = page.locator("#work .home-work-grid");
  expect(await work.evaluate(region => region.scrollWidth <= region.clientWidth + 1)).toBe(true);
  await expect(work.locator(".home-work-card")).toHaveCount(7);
  for (const card of await work.locator(".home-work-card").all()) {
    await expect(card.getByRole("link")).toHaveCount(1);
    await expect(card.getByText("View case study")).toBeVisible();
  }
  const contact = page.locator("#contact");
  for (const link of await contact.getByRole("list", { name: "Contact directly" }).getByRole("link").all()) {
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  expect(await contact.locator("form").evaluate(form => Boolean(form.compareDocumentPosition(
    form.closest("section").querySelector(".studio-contact-rows"),
  ) & Node.DOCUMENT_POSITION_PRECEDING))).toBe(true);
});

test("desktop exposes all service categories and keeps Process within its height budget", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await expect(page.locator("#services summary:visible")).toHaveCount(5);
  const marketing = page.locator("#services details").filter({ has: page.locator("summary").filter({ hasText: "Marketing & visibility" }) });
  const support = page.locator("#services details").filter({ has: page.locator("summary").filter({ hasText: "Ongoing support" }) });
  await marketing.locator("summary").click();
  await support.locator("summary").click();
  await expect(marketing.getByRole("link", { name: /SEO & Local Visibility/i })).toHaveAttribute("href", "/services/seo-local-visibility");
  await expect(support.getByRole("link", { name: /Website Maintenance & Support/i })).toHaveAttribute("href", "/services/website-maintenance");
  expect((await page.locator("#process").boundingBox()).height).toBeLessThanOrEqual(850);
});
