import { expect, test } from "@playwright/test";
import { projects } from "../../app/project-data.ts";

const heroPriority = [
  "mrk-removals-adelaide",
  "fresh-stop",
  "adelaide-wholesale-tyres",
  "on-call-trailers",
];
const orderedHeroProjects = [
  ...heroPriority.map((slug) => projects.find((project) => project.slug === slug)).filter(Boolean),
  ...projects.filter((project) => !heroPriority.includes(project.slug)),
];

test("hero work anchor focuses Selected work below the sticky header", async ({ page }) => {
  await page.setViewportSize({ width: 1150, height: 631 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const work = page.locator("#work");
  const action = page.getByRole("link", { name: "Explore my work" });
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

test("all featured work and studio/demo entries reach their destinations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const featuredSlugs = [
    "mrk-removals-adelaide",
    "fresh-stop",
    "adelaide-wholesale-tyres",
    "on-call-trailers",
    "247-inventory-system",
    "milestone-renovate",
  ];
  for (const slug of featuredSlugs) {
    await page.goto("/");
    await page.locator(`article.project-card a[href="/work/${slug}"]`).filter({ hasText: "View project" }).click();
    await expect(page).toHaveURL(new RegExp(`/work/${slug}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  const extraLinks = [
    [/Explore all \d+ projects/, "/work"],
    ["Try interactive demos", "/experience"],
    ["Enter the Virtual Studio", "/studio"],
    ["Explore studio without 3D", "/studio#studio-content"],
  ];
  for (const [name, path] of extraLinks) {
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
  await expect(hero.getByRole("link", { name: "Explore my work" })).toHaveAttribute("href", "#work");

  const previous = stage.getByRole("button", { name: "Previous project" });
  const next = stage.getByRole("button", { name: "Next project" });
  const link = stage.locator("[data-stage-case-link]");
  await expect(link).toHaveAttribute("href", `/work/${orderedHeroProjects[0].slug}`);
  await previous.press("Enter");
  await expect(link).toHaveAttribute("href", `/work/${orderedHeroProjects.at(-1).slug}`);
  await next.press("Space");
  await next.evaluate(button => { button.click(); button.click(); });
  await expect(link).toHaveAttribute("href", `/work/${orderedHeroProjects[2].slug}`);
  await expect(stage.locator(".hero-stage-count")).toHaveText(`03 / ${String(orderedHeroProjects.length).padStart(2, "0")}`);

  const pause = page.getByRole("button", { name: "Pause ticker" });
  await expect(track).toHaveCSS("animation-play-state", "running");
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(track).toHaveCSS("animation-play-state", "paused");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(track).toHaveCSS("animation-name", "none");
  await expect(pause).toBeHidden();
  await previous.click();
  await expect(stage.locator("[data-stage-project-name]")).toContainText(orderedHeroProjects[1].titleName ?? orderedHeroProjects[1].name);
  await expect(link).toHaveAttribute("href", `/work/${orderedHeroProjects[1].slug}`);
  await expect(stage.locator("img")).toHaveCSS("animation-name", "none");
});

test("manual showcase keeps the full capture width across all 19 projects", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const stage = page.locator("[data-project-stage]");
  await expect(stage.getByRole("slider")).toHaveCount(0);
  await expect(stage.getByRole("button")).toHaveCount(2);
  await expect(stage.locator("img")).toHaveAttribute("loading", "eager");
  const clients = page.locator(".folio-ticker-group").first().getByRole("link");
  await expect(clients).toHaveCount(orderedHeroProjects.length);
  await expect(page.locator(".folio-ticker-group").last().locator("a:not([tabindex='-1'])")).toHaveCount(0);
  for (let index = 0; index < orderedHeroProjects.length; index++) {
    const project = orderedHeroProjects[index];
    await expect(stage.locator("[data-stage-case-link]")).toHaveAttribute("href", `/work/${project.slug}`);
    const image = stage.locator("img");
    await image.evaluate(img => img.decode());
    const frame = await image.evaluate(img => ({
      widthDelta: img.clientWidth - img.parentElement.clientWidth,
      ratio: img.parentElement.clientHeight / img.parentElement.clientWidth,
      intrinsic: img.naturalHeight / img.naturalWidth,
    }));
    expect(frame.widthDelta).toBe(0);
    expect(frame.ratio).toBeCloseTo(project.slug === "jufaja-homes" ? 1237 / 2400 : frame.intrinsic, 2);
    await stage.getByRole("button", { name: "Next project" }).click();
  }
  await expect(stage.locator(".hero-stage-count")).toHaveText(`01 / ${String(orderedHeroProjects.length).padStart(2, "0")}`);
});

test("hero rotates through three projects and pauses while the pointer is over the stage", async ({ page }) => {
  test.setTimeout(55000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const stage = page.locator("[data-project-stage]");
  await expect(stage).toBeInViewport();
  const startScroll = await page.evaluate(() => window.scrollY);
  for (const project of orderedHeroProjects.slice(0, 4)) {
    await expect(stage).toHaveAttribute("data-displayed-slug", project.slug, { timeout: 12500 });
    await expect(stage.locator("[data-stage-case-link]")).toHaveAttribute("href", `/work/${project.slug}`);
  }
  await stage.hover();
  const paused = await stage.getAttribute("data-displayed-slug");
  await page.waitForTimeout(7000);
  await expect(stage).toHaveAttribute("data-displayed-slug", paused);
  await page.mouse.move(0, 0);
  await expect(stage).toHaveAttribute("data-displayed-slug", orderedHeroProjects[4].slug, { timeout: 12500 });
  expect(await page.evaluate(() => window.scrollY)).toBe(startScroll);
});
