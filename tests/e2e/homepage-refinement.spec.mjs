import { expect, test } from "@playwright/test";

test("hero work anchor focuses Selected work below the sticky header", async ({ page }) => {
  await page.setViewportSize({ width: 1150, height: 631 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const work = page.locator("#work");
  const action = page.getByRole("link", { name: "Explore case studies" });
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
    [/Milestone Renovate.*View case study/, "/work/milestone-renovate"],
    [/247 Inventory System.*View case study/, "/work/247-inventory-system"],
    [/On Call Trailers.*View case study/, "/work/on-call-trailers"],
    [/HF Removals Adelaide.*View case study/, "/work/hf-removals-adelaide"],
    [/Wild Pest Solutions.*View case study/, "/work/wild-pest-solutions"],
    [/Fresh Stop.*View case study/, "/work/fresh-stop"],
    [/MRK Removals Adelaide.*View case study/, "/work/mrk-removals-adelaide"],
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

test("the hero project stage supports switching, rapid clicks, reduced motion and a separate accessible ticker control", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const hero = page.locator(".folio-hero");
  const stage = hero.locator("[data-project-stage]");
  const track = page.locator(".folio-ticker-track");

  await expect(page.locator(".folio-ticker-group").nth(1)).toHaveAttribute("aria-hidden", "true");
  await expect(hero.locator("figure")).toHaveCount(1);
  await expect(hero.getByRole("link", { name: "Explore case studies" })).toHaveAttribute("href", "#work");

  const chooser = stage.getByRole("combobox", { name: "Choose project" });
  await expect(chooser).toHaveValue("jufaja-homes");
  await chooser.focus();
  await page.keyboard.press("End");
  await expect(stage.locator("[data-stage-case-link]")).toHaveAttribute("href", "/work/mrk-removals-adelaide");
  await chooser.selectOption("maple-rentals");
  await chooser.selectOption("jufaja-homes");
  await chooser.selectOption("mrk-removals-adelaide");
  await expect(stage).toHaveAttribute("data-displayed-slug", "mrk-removals-adelaide");

  const pause = page.getByRole("button", { name: "Pause ticker" });
  await expect(track).toHaveCSS("animation-play-state", "running");
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(track).toHaveCSS("animation-play-state", "paused");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(track).toHaveCSS("animation-name", "none");
  await expect(pause).toBeHidden();
  await chooser.selectOption("maple-rentals");
  await expect(stage).toHaveAttribute("data-revealing", "false");
  await expect(stage.locator("[data-stage-project-name]")).toHaveText("Maple Rentals");
  await expect(stage.locator("[data-stage-case-link]")).toHaveAttribute("href", "/work/maple-rentals");
});

test("blueprint reveal follows the visitor and respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const slider = page.getByRole("slider", { name: "Reveal blueprint" });
  await expect(slider).toHaveValue("34");
  await expect(page.locator(".draft-print")).toHaveCSS("animation-name", "none");
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "100% blueprint");
  await slider.press("Home");
  await expect(slider).toHaveValue("0");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await slider.click({ position: { x: 80, y: 50 } });
  await expect(slider).not.toHaveValue("0");
  await expect(page.getByRole("button", { name: "Play slideshow" })).toBeVisible();
});
