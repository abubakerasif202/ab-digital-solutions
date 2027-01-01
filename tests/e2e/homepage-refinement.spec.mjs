import { freshStopLive } from "../../app/components/home/fresh-stop-live.ts";
import { expect, test } from "@playwright/test";
import { projects } from "../../app/project-data.ts";
import { getDeviceShots } from "../../app/work/device-shots.ts";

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
  const action = page.getByRole("link", { name: "View work" });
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
    await page.locator(`#work h3 a[href="/work/${slug}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/work/${slug}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  const extraLinks = [
    [/View all \d+ projects/, "/work"],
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
  await expect(hero.getByRole("link", { name: "View work" })).toHaveAttribute("href", "#work");

  const previous = stage.getByRole("button", { name: "Previous project" });
  const next = stage.getByRole("button", { name: "Next project" });
  const link = stage.locator("[data-stage-case-link]");
  await expect(stage).toHaveAttribute("data-settled", "true");
  const initial = await stage.getAttribute("data-displayed-slug");
  const start = orderedHeroProjects.findIndex(project => project.slug === initial);
  expect(start).toBeGreaterThanOrEqual(0);
  const at = offset => orderedHeroProjects[(start + offset + orderedHeroProjects.length) % orderedHeroProjects.length];
  await expect(link).toHaveAttribute("href", `/work/${at(0).slug}`);
  await previous.press("Enter");
  await expect(link).toHaveAttribute("href", `/work/${at(-1).slug}`);
  await next.press("Space");
  await next.evaluate(button => { button.click(); button.click(); });
  await expect(link).toHaveAttribute("href", `/work/${at(2).slug}`);
  await expect(stage.locator(".hero-stage-count")).toHaveText(`${String(orderedHeroProjects.indexOf(at(2)) + 1).padStart(2, "0")} / ${String(orderedHeroProjects.length).padStart(2, "0")}`);

  const pause = page.getByRole("button", { name: "Pause ticker" });
  await pause.scrollIntoViewIfNeeded();
  await expect(track).toHaveCSS("animation-play-state", "running");
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(track).toHaveCSS("animation-play-state", "paused");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(track).toHaveCSS("animation-name", "none");
  await expect(pause).toBeHidden();
  await previous.click();
  await expect(stage.locator("[data-stage-project-name]")).toContainText(at(1).titleName ?? at(1).name);
  await expect(link).toHaveAttribute("href", `/work/${at(1).slug}`);
  await expect(stage.locator(".hero-stage-img")).toHaveCSS("animation-name", "none");
});

test("manual showcase keeps the full capture width across all 19 projects", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const stage = page.locator("[data-project-stage]");
  await expect(stage.getByRole("slider")).toHaveCount(0);
  await expect(stage.getByRole("button")).toHaveCount(2);
  await expect(stage.locator(".hero-stage-img")).toHaveAttribute("loading", "eager");
  const clients = page.locator(".folio-ticker-group").first().getByRole("link");
  await expect(clients).toHaveCount(orderedHeroProjects.length);
  await expect(page.locator(".folio-ticker-group").last().locator("a:not([tabindex='-1'])")).toHaveCount(0);
  const controlsOffset = () => stage.evaluate(s => s.querySelector(".hero-stage-controls").getBoundingClientRect().top - s.getBoundingClientRect().top);
  const controlsY = await controlsOffset();
  for (let index = 0; index < orderedHeroProjects.length; index++) {
    const project = orderedHeroProjects[index];
    await expect(stage.locator("[data-stage-case-link]")).toHaveAttribute("href", `/work/${project.slug}`);
    const phone = stage.locator(".stage-phone img");
    if (project.slug === "jufaja-homes") await expect(phone).toHaveCount(0);
    else {
      await phone.evaluate(img => img.decode());
      expect(await phone.evaluate(img => decodeURIComponent(img.currentSrc))).toContain(project.slug === "fresh-stop" ? freshStopLive.mobile : getDeviceShots(project).mobile);
    }
    expect(await controlsOffset()).toBeCloseTo(controlsY, 0);
    const image = stage.locator(".hero-stage-img");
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

test("hero shuffles a complete cycle without repeats, respects hover and resumes with focus", async ({ page }) => {
  test.setTimeout(210000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  // Deterministic Fisher-Yates draws without accelerating the 6.5s presentation.
  await page.addInitScript(() => {
    let seed = 104;
    Math.random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  });
  await page.goto("/");
  const stage = page.locator("[data-project-stage]");
  await expect(stage).toBeInViewport();
  const startScroll = await page.evaluate(() => window.scrollY);
  await expect(stage).toHaveAttribute("data-settled", "true");
  const seen = new Set();
  const check = async () => {
    const slug = await stage.getAttribute("data-displayed-slug");
    const project = orderedHeroProjects.find(item => item.slug === slug);
    expect(project).toBeDefined();
    expect(seen.has(slug)).toBe(false);
    seen.add(slug);
    const count = String(orderedHeroProjects.indexOf(project) + 1).padStart(2, "0");
    await expect(stage.locator(".hero-stage-count")).toHaveText(`${count} / ${orderedHeroProjects.length}`);
    await expect(stage.locator("[data-stage-case-link]")).toHaveAttribute("href", `/work/${slug}`);
    await expect(stage.locator(".hero-stage-img")).toHaveAttribute("alt", project.alt);
    await expect(stage.locator("[data-stage-project-name]")).toContainText(project.titleName ?? project.name);
    return slug;
  };
  let current = await check();
  for (let i = 0; i < 5; i++) {
    await expect(stage).not.toHaveAttribute("data-displayed-slug", current, { timeout: 12500 });
    current = await check();
  }
  await stage.hover();
  const paused = await stage.getAttribute("data-displayed-slug");
  await page.waitForTimeout(7000);
  await expect(stage).toHaveAttribute("data-displayed-slug", paused);
  await page.mouse.move(0, 0);
  await expect(stage).not.toHaveAttribute("data-displayed-slug", paused, { timeout: 12500 });
  current = await check();
  const toggle = stage.getByRole("button", { name: /slideshow/ });
  await toggle.focus();
  await expect(stage).toHaveAttribute("data-running", "false");
  await toggle.press("Enter");
  await expect(toggle).toHaveAccessibleName("Play slideshow");
  await toggle.press("Enter");
  await expect(toggle).toBeFocused();
  await expect(stage).toHaveAttribute("data-running", "true");
  while (seen.size < orderedHeroProjects.length) {
    await expect(stage).not.toHaveAttribute("data-displayed-slug", current, { timeout: 12500 });
    current = await check();
  }
  await expect(stage).not.toHaveAttribute("data-displayed-slug", current, { timeout: 12500 });
  seen.clear();
  await check();
  expect(await page.evaluate(() => window.scrollY)).toBe(startScroll);
});

test("phone stage is visible on arrival, supports swipe and stops on pause or loss of visibility", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const stage = page.locator("[data-project-stage]");
  await expect(stage).toHaveAttribute("data-running", "true");
  expect(844 - (await stage.boundingBox()).y).toBeGreaterThanOrEqual(220);
  const media = stage.locator(".hero-stage-media");
  const touch = { pointerType: "touch", isPrimary: true, clientY: 625 };
  await media.dispatchEvent("pointerdown", { ...touch, clientX: 300 });
  await media.dispatchEvent("pointerup", { ...touch, clientX: 80 });
  await expect(stage).toHaveAttribute("data-displayed-slug", orderedHeroProjects[1].slug);
  await expect(stage.getByRole("status")).toContainText("Project 2");
  for (const paused of [true, false]) {
    await page.evaluate(value => window.dispatchEvent(new CustomEvent("ab-motion-pause", { detail: { paused: value } })), paused);
    await expect(stage).toHaveAttribute("data-running", String(!paused));
  }
  for (const hidden of [true, false]) {
    await page.evaluate(value => {
      Object.defineProperty(document, "hidden", { configurable: true, value });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
    await expect(stage).toHaveAttribute("data-running", String(!hidden));
  }
  await page.locator("#services").evaluate(el => el.scrollIntoView({ behavior: "instant" }));
  await expect(stage).toHaveAttribute("data-running", "false");
  await expect(stage.locator(".stage-scroll")).toHaveCount(0);
});

test("failed showcase requests retain the displayed image, title and case link and allow recovery", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const [first, second] = orderedHeroProjects;
  const broken = url => decodeURIComponent(url.href).includes(second.slug === "fresh-stop" ? freshStopLive.image : second.image);
  await page.route(broken, route => route.abort("failed"));
  await page.goto("/");
  const stage = page.locator("[data-project-stage]");
  await expect(stage).toHaveAttribute("data-settled", "true");
  const next = stage.getByRole("button", { name: "Next project" });
  const failure = page.waitForEvent("requestfailed", req => broken(new URL(req.url())));
  await next.press("ArrowRight");
  await failure;
  await expect(stage).toHaveAttribute("data-settled", "true");
  await expect(stage.locator(".hero-stage-img")).toHaveAttribute("alt", first.alt);
  await expect(stage.locator("[data-stage-project-name]")).toContainText(first.titleName ?? first.name);
  await expect(stage.locator("[data-stage-case-link]")).toHaveAttribute("href", `/work/${first.slug}`);
  await page.unroute(broken);
  await next.press("ArrowRight");
  await expect(stage.locator("[data-stage-case-link]")).toHaveAttribute("href", `/work/${second.slug}`);
  await expect(stage.locator(".hero-stage-img")).toHaveAttribute("alt", second.alt);
});

test("pausing during a delayed opening keeps the poster and its link", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    // Fisher-Yates with zero draws places the second project first.
    Math.random = () => 0;
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function () {
      if (this.isConnected) return decode.call(this);
      return new Promise(resolve => { window.releaseOpening = resolve; });
    };
  });
  await page.goto("/");
  await page.waitForFunction(() => typeof window.releaseOpening === "function");
  const stage = page.locator("[data-project-stage]");
  await stage.getByRole("button", { name: "Pause slideshow" }).click();
  await page.evaluate(() => window.releaseOpening());
  await expect(stage).toHaveAttribute("data-settled", "true");
  await expect(stage).toHaveAttribute("data-displayed-slug", orderedHeroProjects[0].slug);
  await expect(stage.locator("[data-stage-case-link]")).toHaveAttribute("href", "/work/" + orderedHeroProjects[0].slug);
});
