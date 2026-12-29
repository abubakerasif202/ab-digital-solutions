import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const evidence = process.env.QA_OUT || "outputs/cinematic-review";
const routes = ["/", "/work", "/services", "/about", "/contact", "/work/jufaja-homes", "/services/web-design-sydney"];
for (const width of [320, 375, 390, 768, 1440, 1920]) {
  test(`Folio routes preserve layout and SEO at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    for (const route of routes) {
      const response = await page.goto(route, { waitUntil: "networkidle" });
      expect(response.status(), route).toBe(200);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toBeVisible();
      expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toContain("abwebstudio.com.au");
      const bounds = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
      expect(bounds.content, route).toBeLessThanOrEqual(bounds.viewport + 1);
      await page.locator("footer").scrollIntoViewIfNeeded();
      // A lazy image can expose its fallback src before the browser selects a
      // request. Decode selected sources; viewport-visible images must load too.
      await expect.poll(() => page.locator("img").evaluateAll(async (images) => {
        // A viewport rectangle alone can mistake a clipped lazy image for a visible one.
        const visibleImages = await new Promise(resolve => {
          if (images.length === 0) return resolve(new Set());
          const visible = new Set();
          const pending = new Set(images);
          const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
              if (entry.isIntersecting && entry.intersectionRatio > 0) visible.add(entry.target);
              pending.delete(entry.target);
            }
            if (pending.size === 0) {
              observer.disconnect();
              resolve(visible);
            }
          });
          images.forEach(image => observer.observe(image));
        });
        const results = await Promise.all(images.map(async (image) => {
          const visible = visibleImages.has(image) && image.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
          if (!image.currentSrc && !visible) return null;
          try {
            if (!visible) {
              // An offscreen responsive element may wait on a later lazy-load
              // candidate. Validate the exact already-selected bytes separately.
              const selected = new Image();
              selected.src = image.currentSrc;
              await selected.decode();
              return selected.naturalWidth > 0 ? null : { currentSrc: image.currentSrc, error: "selected source has no decoded pixels" };
            }
            await image.decode();
            return image.currentSrc && image.naturalWidth > 0 ? null : { src: image.src, currentSrc: image.currentSrc, error: "visible image has no decoded pixels" };
          } catch (error) {
            return { src: image.src, currentSrc: image.currentSrc, error: String(error) };
          }
        }));
        return results.filter(Boolean);
      }), { message: `${route}: selected images decode and visible images load` }).toEqual([]);
      if (route === "/") {
        await page.locator("#work-heading").scrollIntoViewIfNeeded();
        await expect(page.locator("#hero-heading")).toHaveText("Websites built to generate more enquiries.");
        const contrast = await page.locator("#work-heading").evaluate((element) => {
          const rgb = value => value.match(/[\d.]+/g).slice(0, 3).map(Number);
          const luminance = channels => channels.map(channel => {
            const value = channel / 255;
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
          }).reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
          // A clipped gradient paints the glyphs even when color is transparent.
          // Check every opaque foreground stop against every scene stop, not
          // just the inherited body background behind the gradient layers.
          const stops = value => (value.match(/rgb\([^)]+\)/g) ?? []).map(rgb).map(luminance);
          let ancestor = element;
          let backgrounds = [];
          while (ancestor && !backgrounds.length) {
            const style = getComputedStyle(ancestor);
            backgrounds = stops(style.backgroundImage + " " + style.backgroundColor);
            ancestor = ancestor.parentElement;
          }
          const foregrounds = [element, ...element.querySelectorAll("em")].flatMap(text => {
            const style = getComputedStyle(text);
            const values = stops(style.backgroundClip === "text" ? style.backgroundImage : style.color);
            if (!values.length) throw new Error("No visible heading paint: " + text.textContent);
            return values;
          });
          if (!backgrounds.length) throw new Error("No opaque scene background");
          return Math.min(...foregrounds.flatMap(foreground => backgrounds.map(background =>
            (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)
          )));
        });
        expect(contrast, "Selected work heading contrast").toBeGreaterThanOrEqual(3);
        await mkdir(evidence, { recursive: true });
        await page.screenshot({ path: `${evidence}/${width}-selected-work.png` });
        await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
        await page.screenshot({ path: `${evidence}/${width}-home.png` });
      }
    }
    expect(errors).toEqual([]);
  });
}

test("the ticker supports keyboard pause and respects live reduced motion", async ({ page }) => {
  await page.goto("/");
  const column = page.locator(".folio-ticker-track");
  const pause = page.getByRole("button", { name: "Pause ticker" });
  await pause.scrollIntoViewIfNeeded();
  await expect(column).toHaveCSS("animation-play-state", "running");
  await expect(column).toHaveCSS("animation-name", "folio-marquee");
  await pause.focus();
  await pause.press("Space");
  await expect(pause).toBeFocused();
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(column).toHaveCSS("animation-play-state", "paused");
  await pause.press("Space");
  // Releasing manual pause keeps the focus hold until the keyboard leaves the band.
  await expect(pause).toHaveAttribute("aria-pressed", "false");
  await expect(pause).toBeFocused();
  await expect(column).toHaveCSS("animation-play-state", "paused");
  await page.keyboard.press("Tab");
  await expect(pause).not.toBeFocused();
  await expect(column.locator("a").first()).toBeFocused();
  await expect(column).toHaveCSS("animation-play-state", "paused");
  await page.locator("#work h3 a").first().focus();
  await pause.scrollIntoViewIfNeeded();
  await expect(column).toHaveCSS("animation-play-state", "running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(column).toHaveCSS("animation-name", "none");
  await expect(pause).toBeHidden();
  await page.getByRole("link", { name: "Explore my work", exact: true }).click();
  await expect(page).toHaveURL(/#work$/);
});

test("mobile menu preserves keyboard focus and homepage enquiries retain submission behavior", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.click();
  await expect(page.getByRole("navigation", { name: "Primary navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  let submissions = 0;
  await page.route("**/api/contact", async (route) => {
    submissions++;
    expect(route.request().postDataJSON().services).toContain("Website design & development");
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.locator(".folio-hero").getByRole("link", { name: "Get a free quote" }).click();
  await expect(page).toHaveURL(/#project-enquiry$/);
  await expect(page.locator('input[name="service"]:checked')).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Website", exact: true }).check();
  await page.getByLabel("Name").fill("Cinematic QA");
  await page.getByLabel("Email").fill("qa@example.invalid");
  await page.getByLabel(/Project details/).fill("Automated browser validation. No real email is sent.");
  await page.getByRole("button", { name: "Get a free quote", exact: true }).click();
  await expect(page.getByRole("form", { name: "Project enquiry" }).getByRole("status")).toContainText(/sent|thank|received/i);
  expect(submissions).toBe(1);
});
