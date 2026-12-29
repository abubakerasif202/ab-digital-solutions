import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const evidence = process.env.QA_OUT || "qa/immersive-sydney";
test.use({ channel: "chromium" });
test.beforeEach(async ({ page, baseURL }) => {
  if (!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname)) throw new Error("Studio QA must run locally.");
  await mkdir(evidence, { recursive: true });
  await page.route("**/api/analytics", (route) => route.fulfill({ status: 204 }));
  await page.route("**/va.vercel-scripts.com/**", (route) => route.fulfill({ status: 200, body: "" }));
});

test("desktop: arrival pauses, replays and keeps one 3D renderer across departments", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const failures = [];
  page.on("pageerror", (error) => failures.push(error.message));
  await page.goto("/studio");
  await page.getByRole("button", { name: "Enter the Studio", exact: true }).click();
  await page.getByRole("button", { name: "Pause arrival" }).click({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Resume arrival" })).toBeVisible();
  await page.locator("canvas").evaluate((canvas) => { canvas.dataset.rendererIdentity = "original"; });
  await page.screenshot({ path: evidence + "/1440-arrival.png" });
  await page.getByRole("button", { name: "Skip intro" }).click();
  const nav = page.getByRole("navigation", { name: "Studio rooms" });
  for (const [label, slug] of [
    ["Reception", "reception"], ["Portfolio gallery", "portfolio"], ["Services atelier", "services"],
    ["Development", "development"], ["AI automation lab", "automation"], ["SEO and marketing", "marketing"],
    ["Creative design", "creative"], ["Rooftop terrace", "roof"], ["Consultation lounge", "consultation"],
  ]) {
    await nav.getByRole("button", { name: label, exact: false }).click();
    await expect(page.locator("#studio-panel-heading")).toBeFocused();
    await expect(page.locator("canvas[data-renderer-identity='original']")).toHaveCount(1);
    await page.waitForTimeout(3050); // Wait for the cross-floor camera path, not the DOM panel.
    await page.screenshot({ path: evidence + "/1440-" + slug + ".png" });
  }
  await page.getByRole("button", { name: "View options" }).click();
  await page.getByLabel("Graphics quality").selectOption("ultra");
  await expect(page.locator(".ab-spatial-canvas")).toHaveAttribute("data-quality", "ultra");
  await page.getByLabel("Graphics quality").selectOption("low");
  await expect(page.locator(".ab-spatial-canvas")).toHaveAttribute("data-quality", "low");
  await page.getByRole("button", { name: "Replay arrival" }).click();
  await expect(page.getByRole("button", { name: "Pause arrival" })).toBeVisible();
  await page.getByRole("button", { name: "Skip intro" }).click();
  expect(failures).toEqual([]);
});

test("mobile: reduced motion stays in 3D and the walk map responds to movement", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/studio");
  const start = performance.now();
  await page.getByRole("button", { name: "Enter the Studio", exact: true }).click();
  await expect(page.locator("[data-mode]")).toHaveAttribute("data-mode", "explore", { timeout: 30_000 });
  const activationMs = Math.round(performance.now() - start);
  await page.getByRole("button", { name: "View options" }).click();
  await page.getByRole("button", { name: "Free exploration" }).click();
  const canvas = page.locator(".ab-spatial-canvas canvas");
  await expect(canvas).toBeFocused();
  await expect(canvas).not.toHaveAttribute("aria-hidden", "true");
  await expect(canvas).toHaveAccessibleName(/Free exploration.*press Escape to exit/);
  const marker = page.getByRole("img", { name: "Ground floor position map" }).locator("span");
  const initial = await marker.getAttribute("style");
  await page.keyboard.down("ArrowUp");
  const frameSample = await page.evaluate(() => new Promise((resolve) => {
    let first = 0, frames = 0;
    function tick(now) {
      if (!first) first = now;
      frames++;
      if (now - first < 1000) requestAnimationFrame(tick);
      else resolve({ frames, elapsedMs: Math.round(now - first) });
    }
    requestAnimationFrame(tick);
  }));
  await page.keyboard.up("ArrowUp");
  await expect.poll(() => marker.getAttribute("style")).not.toBe(initial);
  const minimap = page.getByRole("button", { name: /Walk to a point on the map/ });
  const mapBox = await minimap.boundingBox();
  expect(mapBox).not.toBeNull();
  const touchX = .58;
  const touchZ = .74;
  await minimap.tap({ position: { x: Math.round(mapBox.width * touchX), y: Math.round(mapBox.height * touchZ) } });
  await expect.poll(async () => {
    const position = await marker.evaluate((element) => ({
      x: parseFloat(element.style.left) / 100,
      z: parseFloat(element.style.top) / 100,
    }));
    return Math.hypot(position.x - touchX, position.z - touchZ);
  }, { timeout: 20_000 }).toBeLessThan(.035);
  await page.screenshot({ path: evidence + "/390-free-exploration.png" });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Exit walk mode" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "View options" })).toBeFocused();
  await expect(canvas).toHaveAttribute("aria-hidden", "true");
  const nav = page.getByRole("navigation", { name: "Studio rooms" });
  await nav.getByRole("button", { name: "Rooftop terrace" }).click();
  await expect(page.getByRole("heading", { name: "A view across Sydney Harbour", level: 2 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Explore Services", exact: true })).toHaveCount(0);
  await expect(page.locator("aside").getByRole("link", { name: "Start a project" })).toHaveAttribute("href", "/contact#project-enquiry");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: evidence + "/390-roof.png" });
  await page.getByRole("button", { name: "View options" }).click();
  await page.getByRole("button", { name: /Back to entrance/ }).click();
  await page.getByRole("button", { name: "Free exploration" }).click();
  await expect(page.getByRole("img", { name: "Ground floor position map" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Rooftop position map" })).toHaveCount(0);
  await writeFile(evidence + "/390-performance.json", JSON.stringify({ activationMs, frameSample, browser: browser.version(), conditions: "Local headless Chromium, 390×844, reduced motion, browser animation callback cadence while holding ArrowUp; not a physical-device GPU benchmark." }, null, 2));
  await context.close();
});

test("320px: entering walk mode from an open room keeps the walk controls below the site header", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/studio");
  await page.getByRole("button", { name: "Enter the Studio", exact: true }).click();
  await expect(page.locator("[data-mode]")).toHaveAttribute("data-mode", "explore", { timeout: 30_000 });
  await page.getByRole("navigation", { name: "Studio rooms" }).getByRole("button", { name: "Portfolio gallery" }).click();
  await expect(page.locator("#studio-panel-heading")).toBeFocused();
  const options = page.getByRole("button", { name: "View options" });
  await options.scrollIntoViewIfNeeded();
  await options.click();
  await page.getByRole("button", { name: "Free exploration" }).click();
  const exit = page.getByRole("button", { name: "Exit walk mode" });
  await expect(exit).toBeVisible();
  const headerBottom = await page.locator("header").first().evaluate((element) => element.getBoundingClientRect().bottom);
  const stageTop = () => page.locator("[data-mode]").evaluate((element) => element.getBoundingClientRect().top);
  await expect.poll(stageTop).toBeGreaterThanOrEqual(headerBottom - 1);
  for (const control of [exit, page.getByRole("button", { name: /Walk to a point on the map/ })]) {
    const box = await control.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(headerBottom - 1);
    expect(box.y + box.height).toBeLessThanOrEqual(720);
  }
  await page.screenshot({ path: evidence + "/320-walk-from-room.png" });
});

test("warmup precompiles every floor's lighting: no shader program links after the studio is ready", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    window.__links = [];
    // Production must not block on shader diagnostics: on ANGLE/D3D each log read waits for the driver.
    window.__infoLogs = 0;
    const infoLog = WebGL2RenderingContext.prototype.getProgramInfoLog;
    WebGL2RenderingContext.prototype.getProgramInfoLog = function (program) { window.__infoLogs++; return infoLog.call(this, program); };
    const link = WebGL2RenderingContext.prototype.linkProgram;
    WebGL2RenderingContext.prototype.linkProgram = function (program) {
      // Name the program in the failure message: material type, point-light count and key features.
      const source = (this.getAttachedShaders(program) || []).map((shader) => this.getShaderSource(shader) || "").join("\n");
      const type = ["PHYSICAL", "STANDARD", "LAMBERT", "PHONG", "BASIC"].find((name) => source.includes("#define " + name)) || "OTHER";
      const lights = (source.match(/pointLights\[ (\d+) \]/) || [])[1] || "0";
      const flags = ["USE_INSTANCING", "USE_SKINNING", "USE_COLOR", "USE_MAP", "USE_FOG"].filter((flag) => source.includes("#define " + flag));
      window.__links.push([window.__probeLabel || "boot", type, "P" + lights, ...flags].join(" "));
      return link.call(this, program);
    };
  });
  await page.goto("/studio");
  await page.getByRole("button", { name: "Enter the Studio", exact: true }).click();
  await expect(page.locator("[data-mode]")).toHaveAttribute("data-mode", "explore", { timeout: 60_000 });
  await expect(page.locator(".ab-spatial-canvas")).toHaveAttribute("data-warmup", "done");
  await page.evaluate(() => { window.__links.length = 0; window.__infoLogs = 0; });
  const nav = page.getByRole("navigation", { name: "Studio rooms" });
  // Ground → Level 1 → rooftop (crossing the overlap where both decks are lit) → ground.
  for (const room of ["Reception", "Development", "Rooftop terrace", "Consultation lounge"]) {
    await page.evaluate((label) => { window.__probeLabel = label; }, room);
    await nav.getByRole("button", { name: room }).click();
    await page.waitForTimeout(3500);
  }
  await nav.getByRole("button", { name: "Rooftop terrace" }).click();
  await page.waitForTimeout(3500);
  await page.evaluate(() => { window.__probeLabel = "rooftop walk"; });
  await page.getByRole("button", { name: "View options" }).click();
  await page.getByRole("button", { name: "Free exploration" }).click();
  await page.keyboard.down("ArrowUp"); await page.waitForTimeout(1200); await page.keyboard.up("ArrowUp");
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape");
  // Quality changes rebuild landmark detail and trees; the rebuilt materials must reuse cached programs.
  await page.getByRole("button", { name: "View options" }).click();
  for (const tier of ["low", "ultra"]) {
    await page.evaluate((label) => { window.__probeLabel = label; }, "quality " + tier);
    await page.getByLabel("Graphics quality").selectOption(tier);
    await expect(page.locator(".ab-spatial-canvas")).toHaveAttribute("data-quality", tier);
    await page.waitForTimeout(1500);
  }
  expect(await page.evaluate(() => window.__links)).toEqual([]);
  expect(await page.evaluate(() => window.__infoLogs), "shader diagnostics read after readiness").toBe(0);
});

test("deferred disposal is safe when the studio unmounts or loses its context mid-rebuild", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const failures = [];
  page.on("pageerror", (error) => failures.push(error.message));
  const enter = async () => {
    await page.goto("/studio");
    await page.getByRole("button", { name: "Enter the Studio", exact: true }).click();
    await expect(page.locator("[data-mode]")).toHaveAttribute("data-mode", "explore", { timeout: 60_000 });
    await page.getByRole("button", { name: "View options" }).click();
  };
  // Unmount inside the two-frame disposal window.
  await enter();
  await page.getByLabel("Graphics quality").selectOption("ultra");
  await page.getByRole("link", { name: "Back to website" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForTimeout(1500); // past the frame and timer fallbacks
  // Lose the context inside the window; the existing failure path must take over cleanly.
  await enter();
  await page.getByLabel("Graphics quality").selectOption("ultra");
  await page.locator(".ab-spatial-canvas canvas").evaluate((canvas) => canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext());
  await page.waitForTimeout(1500);
  await expect(page.locator("[data-mode]")).toHaveAttribute("data-mode", /failed|explore/);
  expect(failures).toEqual([]);
});

test("third-person walk camera switches without moving the visitor", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/studio");
  await page.getByRole("button", { name: "Enter the Studio", exact: true }).click();
  await expect(page.locator("[data-mode]")).toHaveAttribute("data-mode", "explore", { timeout: 30_000 });
  const options = page.getByRole("button", { name: "View options" });
  await options.click();
  await page.getByRole("button", { name: "Free exploration" }).click();
  const canvas = page.locator(".ab-spatial-canvas canvas");
  const marker = page.getByRole("img", { name: "Ground floor position map" }).locator("span");
  await expect(canvas).toHaveAttribute("data-walk-camera", "first-person");
  const entranceMarker = await marker.getAttribute("style");

  await options.click();
  const thirdPerson = page.getByRole("button", { name: "Third-person camera" });
  await expect(thirdPerson).toHaveAttribute("aria-pressed", "false");
  await thirdPerson.click();
  await expect(canvas).toHaveAttribute("data-walk-camera", "third-person");
  await expect(canvas).toBeFocused();
  await expect(marker).toHaveAttribute("style", entranceMarker);
  await expect.poll(() => canvas.evaluate((element) => element.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
  await page.screenshot({ path: evidence + "/1280-third-person.png" });



  await page.keyboard.down("ArrowUp");
  await expect.poll(() => marker.getAttribute("style")).not.toBe(entranceMarker);
  await page.keyboard.up("ArrowUp");
  await options.click();
  const movedMarker = await marker.getAttribute("style");
  await expect(thirdPerson).toHaveAttribute("aria-pressed", "true");
  await thirdPerson.click();
  await expect(canvas).toHaveAttribute("data-walk-camera", "first-person");
  await expect(marker).toHaveAttribute("style", movedMarker);
  await expect(canvas).toBeFocused();

  // A pointer destination must hand keyboard control back to the same canvas.
  await page.getByRole("button", { name: /Walk to a point on the map/ }).click({ position: { x: 48, y: 52 } });
  await expect(canvas).toBeFocused();
});
