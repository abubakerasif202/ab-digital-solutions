import { expect, test } from "@playwright/test";
import { captureAnalytics } from "./analytics-capture.mjs";

for (const [width, height] of [[320, 690], [390, 844]]) {
  test(`quote links land the complete Name field below the measured header at ${width}px`, async ({ page }) => {
    const { events } = await captureAnalytics(page);
    await page.route("**/api/contact", route => route.fulfill({ json: { ok: true } }));
    await page.setViewportSize({ width, height });
    await page.goto("/?utm_source=qa");
    await expect.poll(() => events.some(event => event.event_name === "page_view")).toBe(true);
    let clicks = 0;
    const menu = await page.locator(".menu-toggle").boundingBox();
    const quote = await page.locator(".header-project-cta").boundingBox();
    expect(Math.abs(menu.y - quote.y)).toBeLessThan(3);
    for (const selector of [".header-project-cta", ".nav-quote", ".mobile-project-cta", ".folio-hero-actions a[href='#project-enquiry']"]) {
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      if (selector === ".mobile-project-cta") {
        await page.locator("#services").evaluate(node => node.scrollIntoView({ behavior: "instant" }));
        await expect(page.locator(".mobile-action-bar")).toHaveClass(/is-visible/);
      }
      if (selector === ".nav-quote") await page.locator(".menu-toggle").press("Space");
      await page.locator(selector).click();
      await expect(page).toHaveURL(/\?utm_source=qa#project-enquiry$/);
      await expect(page.locator("#project-enquiry")).toBeFocused();
      await expect(page.locator(".menu-toggle")).toHaveAttribute("aria-expanded", "false");
      await expect(page.locator("main")).not.toHaveAttribute("inert");
      const header = await page.locator(".site-header").boundingBox();
      for (const element of ["#project-enquiry", "label[for=full-name]", "#full-name"]) {
        const box = await page.locator(element).boundingBox();
        expect(box.y).toBeGreaterThanOrEqual(header.y + header.height);
        expect(box.y + box.height).toBeLessThanOrEqual(height);
      }
      await page.keyboard.press("Tab");
      await expect(page.locator("#full-name")).toBeFocused();
      // Dismiss the input before starting a separate journey. WebKit otherwise
      // scrolls it back into view while the next sticky control is appearing.
      await page.locator("#full-name").blur();
      clicks++;
      await expect.poll(() => events.filter(event => event.label === "project_cta").length).toBe(clicks);
    }
    await page.goBack();
    await expect(page).toHaveURL(/\?utm_source=qa$/);
  });
}

test("the menu preserves reading position and releases locks on all dismissal paths", async ({ page }) => {
  await page.setViewportSize({ width: 1150, height: 666 });
  await page.goto("/");
  const toggle = page.locator(".menu-toggle");
  await page.locator("#services").evaluate(node => node.scrollIntoView({ behavior: "instant" }));
  // Focus the already visible sticky control without Playwright centring its layout box.
  await toggle.evaluate(button => button.focus({ preventScroll: true }));
  const y = await page.evaluate(() => scrollY);
  const closed = async () => {
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();
    await expect(page.locator("main")).not.toHaveAttribute("inert");
    await expect(page.locator(".site-nav")).toHaveAttribute("inert", "");
    await expect(page.locator("body")).not.toHaveClass(/nav-open/);
  };
  await page.keyboard.press("Enter");
  await expect(page.locator(".site-nav a").first()).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.locator(".nav-phone")).toBeFocused();
  await page.keyboard.press("Escape");
  await closed();
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await toggle.click();
  await page.mouse.click(8, 250);
  await closed();
  await toggle.dblclick();
  await closed();
  await toggle.click();
  await page.setViewportSize({ width: 690, height: 320 });
  await closed();
  await toggle.press("Space");
  await page.locator(".site-nav a[href='/#process']").click();
  await expect(page).toHaveURL(/#process$/);
  await expect(page.locator("main")).not.toHaveAttribute("inert");
});
