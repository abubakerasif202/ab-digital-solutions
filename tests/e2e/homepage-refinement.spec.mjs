import { projects } from "../../app/project-data.ts";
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

  const previous = stage.getByRole("button", { name: "Previous project" });
  const next = stage.getByRole("button", { name: "Next project" });
  const link = stage.locator("[data-stage-case-link]");
  await expect(link).toHaveAttribute("href", "/work/jufaja-homes");
  await previous.press("Enter");
  await expect(link).toHaveAttribute("href", "/work/mrk-removals-adelaide");
  await next.press("Space");
  await next.evaluate(button => { button.click(); button.click(); });
  await expect(link).toHaveAttribute("href", "/work/aftab-sons-transport");
  await expect(stage.locator(".noir-bar span")).toHaveText(`03 / ${projects.length}`);

  const pause = page.getByRole("button", { name: "Pause ticker" });
  await expect(track).toHaveCSS("animation-play-state", "running");
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(track).toHaveCSS("animation-play-state", "paused");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(track).toHaveCSS("animation-name", "none");
  await expect(pause).toBeHidden();
  await previous.click();
  await expect(stage.locator("[data-stage-project-name]")).toContainText("Milestone Renovate");
  await expect(link).toHaveAttribute("href", "/work/milestone-renovate");
  await expect(stage.locator("img")).toHaveCSS("animation-name", "none");
});

test("manual showcase keeps the full capture width and trims only Jufaja's blank footer", async ({ page }) => {
  await page.goto("/");
  const stage = page.locator("[data-project-stage]");
  await expect(stage.getByRole("slider")).toHaveCount(0);
  await expect(stage.getByRole("button")).toHaveCount(2);
  await expect(stage.locator("img")).toHaveAttribute("loading", "eager");
  const clients = page.locator(".folio-ticker-group").first().getByRole("link");
  await expect(clients).toHaveCount(projects.length);
  await expect(page.locator(".folio-ticker-group").last().locator("a:not([tabindex='-1'])")).toHaveCount(0);
  for (let index = 0; index < projects.length; index++) {
    await expect(stage.locator("[data-stage-case-link]")).toHaveAttribute("href", await clients.nth(index).getAttribute("href"));
    const image = stage.locator("img");
    await image.evaluate(img => img.decode());
    const frame = await image.evaluate(img => ({
      widthDelta: img.clientWidth - img.parentElement.clientWidth,
      ratio: img.parentElement.clientHeight / img.parentElement.clientWidth,
      intrinsic: img.naturalHeight / img.naturalWidth,
    }));
    expect(frame.widthDelta).toBe(0);
    expect(frame.ratio).toBeCloseTo(index === 0 ? 1237 / 2400 : frame.intrinsic, 2);
    await stage.getByRole("button", { name: "Next project" }).click();
  }
  await expect(stage.locator(".noir-bar span")).toHaveText(`01 / ${projects.length}`);
});

test("the work presentation keeps its keyboard-operated comparison", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto("/work");
  await page.locator(".scene-launch").first().click();
  const slider = page.getByRole("slider", { name: "Reveal blueprint" });
  await expect(slider).toBeVisible();
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("35");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await expect(slider).toHaveAttribute("aria-valuetext", "35% blueprint");
  await expect(page.locator(".draft-print")).toHaveCSS("clip-path", "inset(0px 65% 0px 0px)");
});
