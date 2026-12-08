import { expect, test } from "@playwright/test";

test("hero work anchor focuses Selected work below the sticky header", async ({ page }) => {
  await page.setViewportSize({ width: 1150, height: 631 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const work = page.locator("#work");
  const action = page.getByRole("link", { name: "Explore our work" });
  await expect(action).toBeInViewport({ ratio: 1 });
  await action.focus();
  await action.press("Enter");
  await expect(work).toBeFocused();
  await expect.poll(() => work.evaluate((section) => {
    const header = document.querySelector(".site-header").getBoundingClientRect();
    const top = section.querySelector("h2").getBoundingClientRect().top;
    return top >= header.bottom && top - header.bottom <= 160;
  })).toBe(true);
});

test("all featured work and both studio entries reach their destinations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const links = [
    [/MRK Removals Adelaide.*View case study/, "/work/mrk-removals-adelaide"],
    [/On Call Trailers.*View case study/, "/work/on-call-trailers"],
    [/247 Inventory System.*View case study/, "/work/247-inventory-system"],
    [/Wild Pest Solutions.*View case study/, "/work/wild-pest-solutions"],
    [/Pept Up Labs.*View case study/, "/work/pept-up-labs"],
    [/HF Removals Adelaide.*View case study/, "/work/hf-removals-adelaide"],
    [/ZQ Removals.*View case study/, "/work/zq-removals"],
    [/Explore all \d+ projects/, "/work"],
    ["Enter the Virtual Studio", "/studio"],
    ["Explore without 3D", "/studio#studio-content"],
  ];
  for (const [name, path] of links) {
    await page.goto("/");
    await page.locator("main").getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (path.includes("#")) await expect(page.locator("#studio-content")).toBeInViewport();
  }
});

test("the harbour effect is decorative, with a separate accessible ticker control", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const hero = page.locator(".folio-hero");
  const plate = hero.locator(".harbour-plate");
  const track = page.locator(".folio-ticker-track");

  // The decorative wall and the duplicate ticker copy add no tab stops and no announcements.
  await expect(plate.locator(".harbour-optics")).toHaveAttribute("aria-hidden", "true");
  expect(await plate.locator("a, button, input, [tabindex]").count()).toBe(0);
  await expect(page.locator(".folio-ticker-group").nth(1)).toHaveAttribute("aria-hidden", "true");

  await expect(hero.locator("figure")).toHaveCount(1);
  await expect(hero.getByRole("link", { name: "Explore our work" })).toHaveAttribute("href", "#work");

  const pause = page.getByRole("button", { name: "Pause ticker" });
  await expect(track).toHaveCSS("animation-play-state", "running");
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(track).toHaveCSS("animation-play-state", "paused");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(track).toHaveCSS("animation-name", "none");
  await expect(plate.locator("canvas")).toHaveCount(0);
  await expect(pause).toBeHidden();
});
