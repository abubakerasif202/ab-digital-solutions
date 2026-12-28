import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", route => route.abort());
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("hero and device selectors load the requested application captures", async ({ page }) => {
  await page.goto("/experience");
  const picker = page.getByRole("group", { name: "Choose an application preview" });
  for (const [name, slug] of [["VANTA", "vanta"], ["Ember & Olive", "ember-olive"], ["AUREL", "aurel"]]) {
    await picker.getByRole("button", { name }).click();
    const hero = page.locator("main header img");
    await expect(hero).toHaveCount(3);
    for (const image of await hero.all()) {
      await expect(image).toHaveAttribute("src", new RegExp("/experience-3/" + slug + "-"));
      await image.evaluate(img => img.decode());
    }
  }
  await page.getByRole("link", { name: "Explore Live Demos" }).click();
  await expect(page).toHaveURL(/#live-demos$/);
  for (const card of await page.locator("[data-showcase]").all()) {
    const slug = await card.getAttribute("data-showcase");
    for (const mode of ["Admin", "Customer"]) {
      await card.getByRole("radio", { name: mode }).check();
      for (const device of ["Tablet", "Mobile", "Desktop"]) {
        await card.getByRole("radio", { name: device }).check();
        const image = card.locator("[data-device] img");
        await expect(image).toHaveAttribute("src", `/experience-3/${slug}-${mode.toLowerCase()}-${device.toLowerCase()}.webp`);
        await image.scrollIntoViewIfNeeded();
        await image.evaluate(img => img.decode());
      }
    }
  }
});

test("compact demo controls expose enquiry and cancel reset without losing focus", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  for (const slug of ["aurel", "vanta", "ember-olive"]) {
    await page.goto("/demo/" + slug);
    const toolbar = page.locator("[data-demo] > header");
    const toggle = toolbar.locator("[aria-controls=demo-actions]");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(await toolbar.evaluate(el => el.offsetHeight)).toBeLessThan(90);
    await toggle.click();
    await expect(toolbar.locator('a[href*="/contact"]')).toBeVisible();
    await toolbar.getByRole("button", { name: "Reset demo" }).click();
    await toolbar.getByRole("button", { name: "Keep" }).click();
    await expect(toolbar.getByRole("button", { name: "Reset demo" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  }
});
