import { expect, test } from "@playwright/test";

test("hero work anchor focuses Selected work below the sticky header", async ({ page }) => {
  await page.setViewportSize({ width: 1150, height: 631 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const work = page.getByRole("region", { name: "Selected work" });
  const action = page.getByRole("link", { name: "Explore Our Work" });
  await expect(action).toBeInViewport({ ratio: 1 });
  await action.focus();
  await action.press("Enter");
  await expect(work).toBeFocused();
  await expect.poll(() => work.evaluate((section) => {
    const header = document.querySelector(".site-header").getBoundingClientRect();
    const top = section.querySelector("h2").getBoundingClientRect().top;
    return top >= header.bottom && top - header.bottom <= 90;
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
    ["Explore the studio without 3D", "/studio#studio-content"],
  ];
  for (const [name, path] of links) {
    await page.goto("/");
    await page.locator("main").getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (path.includes("#")) await expect(page.locator("#studio-content")).toBeInViewport();
  }
});

test("hero keeps the project wall secondary, pausable and silent to assistive technology", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const hero = page.locator(".home-hero");
  const wall = page.locator(".work-wall");
  const column = page.locator(".work-wall-column").first();

  // The decorative wall and the duplicate ticker copy add no tab stops and no announcements.
  await expect(page.locator("#work-wall-track")).toHaveAttribute("aria-hidden", "true");
  expect(await wall.locator("a, button, input, [tabindex]").count()).toBe(0);
  await expect(page.locator(".ruby-service-ticker-group").nth(1)).toHaveAttribute("aria-hidden", "true");
  expect(Number(await wall.evaluate(node => getComputedStyle(node).opacity))).toBeLessThan(0.7);

  // No thumbnail previews compete with the copy; a founder line and one concrete example sit by the CTA.
  await expect(page.locator(".hero-project-inspector, .ruby-proof ul")).toHaveCount(0);
  await expect(hero.locator(".hero-founder-line")).toContainText("Abubakar Asif");
  await expect(hero.getByRole("link", { name: "MRK Removals Adelaide", exact: true })).toHaveAttribute("href", "/work/mrk-removals-adelaide");

  const pause = page.getByRole("button", { name: "Pause project wall" });
  await expect(column).toHaveCSS("animation-play-state", "running");
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(column).toHaveCSS("animation-play-state", "paused");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(column).toHaveCSS("animation-name", "none");
  await expect(pause).toBeHidden();
});
