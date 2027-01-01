import { expect, test } from "@playwright/test";

import { projects } from "../../app/project-data.ts";

// The band names every client in the portfolio registry, in registry order (owner request, 10 December 2026).
const words = projects.map((project) => project.name);

for (const width of [390, 1150]) {
  test.describe(`homepage services ticker at ${width}px`, () => {
    test.use({ viewport: { width, height: 850 }, reducedMotion: "no-preference" });

    test("preserves placement and wording and loops seamlessly without overflow", async ({ page }) => {
      await page.goto("/");
      // The recent-clients band follows the hero and trust row, ahead of the selected work.
      const ticker = page.locator(".folio-hero + .film-trust + .folio-ticker:has(+ #work)");
      await expect(ticker).toBeVisible();
      // Motion begins only once the pause control has hydrated.
      await expect(ticker.locator(".folio-ticker-control[data-ready]")).toBeEnabled();
      await expect(ticker.locator(".folio-ticker-group").first().getByRole("listitem")).toHaveText(words);

      const seam = await ticker.evaluate(async (band) => {
        await document.fonts.ready;
        const viewport = band.querySelector(".folio-ticker-window");
        const track = viewport.firstElementChild;
        const [first, copy] = track.children;
        const [animation] = track.getAnimations();
        const duration = animation.effect.getComputedTiming().duration;
        const x = (element) => element.getBoundingClientRect().left;
        animation.pause();
        animation.currentTime = duration - 2;
        const before = x(copy);
        const right = copy.getBoundingClientRect().right;
        animation.currentTime = duration + 2;
        const after = x(first);
        const labelsFit = [...first.children].every((item) => {
          const label = document.createRange();
          label.selectNodeContents(item);
          return label.getBoundingClientRect().width <= viewport.clientWidth;
        });
        return {
          duration,
          runningInfinitely: animation.effect.getTiming().iterations === Infinity,
          covered: right >= viewport.getBoundingClientRect().right,
          labelsFit,
          seamDistance: before - after,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      expect(seam.duration).toBe(45000);
      expect(seam.runningInfinitely).toBe(true);
      expect(seam.covered).toBe(true);
      expect(seam.labelsFit).toBe(true);
      expect(seam.seamDistance).toBeGreaterThan(0);
      expect(seam.seamDistance).toBeLessThan(1);
      expect(seam.overflow).toBe(0);
    });

    test("can be paused and resumed with the keyboard", async ({ page }) => {
      await page.goto("/", { waitUntil: "networkidle" });
      const control = page.getByRole("button", { name: "Pause ticker" });
      const track = page.locator(".folio-ticker-track");
      await control.scrollIntoViewIfNeeded();
      await expect(track).toHaveCSS("animation-play-state", "running");
      await page.locator(".folio-ticker-window").hover();
      await expect(track).toHaveCSS("animation-play-state", "paused");
      await page.mouse.move(0, 0);
      await expect(track).toHaveCSS("animation-play-state", "running");
      await control.focus();
      await page.keyboard.press("Space");
      await expect(control).toHaveAttribute("aria-pressed", "true");
      await expect(track).toHaveCSS("animation-play-state", "paused");
      await page.keyboard.press("Space");
      await expect(control).toHaveAttribute("aria-pressed", "false");
      await expect(track).toHaveCSS("animation-play-state", "paused");
      await track.evaluate(element => { element.getAnimations()[0].currentTime = 16000; });
      const clients = page.locator(".folio-ticker").getByRole("link");
      for (const [index, project] of projects.entries()) {
        await page.keyboard.press("Tab");
        const link = clients.nth(index);
        await expect(link).toBeFocused();
        await expect(link).toHaveAttribute("href", `/work/${project.slug}`);
        await expect(link).toBeInViewport();
        await expect(track).toHaveCSS("animation-play-state", "paused");
      }
      await page.keyboard.press("Tab");
      await control.scrollIntoViewIfNeeded();
      await expect(track).toHaveCSS("animation-play-state", "running");
    });

    test.describe("before the pause control works", () => {
      test.use({ javaScriptEnabled: false });

      test("keeps all labels visible while its pause control is inert", async ({ page }) => {
        await page.goto("/");
        const ticker = page.getByRole("region", { name: "Recent clients" });
        await expect(ticker.locator(".folio-ticker-group").first().getByRole("listitem")).toHaveText(words);
        await expect(ticker.locator(".folio-ticker-track")).toHaveCSS("animation-name", "none");
        expect(await ticker.evaluate(async band => {
          await document.fonts.ready;
          const strip = band.getBoundingClientRect();
          return [...band.querySelectorAll("ul:not([aria-hidden]) li")].every(item => {
            const label = document.createRange();
            label.selectNodeContents(item);
            const bounds = label.getBoundingClientRect();
            return bounds.left >= strip.left && bounds.right <= strip.right
              && bounds.top >= strip.top && bounds.bottom <= strip.bottom;
          });
        })).toBe(true);
        await expect(ticker.getByRole("button", { name: "Pause ticker" })).toHaveCount(0);
        await expect(ticker.locator("[aria-hidden=true].folio-ticker-group")).toBeHidden();
      });
    });

    test("shows every label in a readable static strip for reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      const ticker = page.getByRole("region", { name: "Recent clients" });
      await expect(ticker.locator(".folio-ticker-group").first().getByRole("listitem")).toHaveText(words);
      await expect(ticker.locator(".folio-ticker-track")).toHaveCSS("animation-name", "none");
      await expect(ticker.locator("[aria-hidden=true].folio-ticker-group")).toBeHidden();
      await expect(ticker.getByRole("button", { name: "Pause ticker" })).toHaveCount(0);
      expect(await ticker.evaluate((band) => [...band.querySelectorAll(".folio-ticker-group li")].filter((item) => item.getClientRects().length).every((item) => {
        const rect = item.getBoundingClientRect();
        const strip = band.getBoundingClientRect();
        return rect.left >= strip.left && rect.right <= strip.right;
      }))).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  });
}
