import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const benchmark = process.argv.includes("--benchmark");
const out = process.env.QA_OUTPUT_DIR || ".asset-cache/premium/" + (benchmark ? "benchmark" : "qa");
await mkdir(out, { recursive: true });
const origin = new URL(process.env.QA_BASE_URL || "http://127.0.0.1:3100").origin;
assert.ok(["127.0.0.1", "localhost"].includes(new URL(origin).hostname));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, chromiumSandbox:true, args: ["--use-angle=swiftshader"] });
const report = { browser: browser.version(), errors: [], warnings: [], shots: [] };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: benchmark ? "no-preference" : "reduce" });
  page.setDefaultTimeout(120000);
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.startsWith("/api/") ? route.continue() : route.fulfill({ status: 204 });
  });
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("response", response => { if (response.status() >= 400) report.errors.push(response.url()); });
  page.on("console", msg => {
    if (msg.type() === "error") report.errors.push(msg.text());
    if (msg.type() === "warning") report.warnings.push(msg.text());
  });
  const button = name => page.getByRole("button", { name, exact: true });
  const shot = async name => {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 0) report.errors.push(name + " overflow " + overflow);
    await page.screenshot({ path: out + "/" + name + ".jpg", quality: 92 });
    report.shots.push(name);
    console.log(name);
  };
  await page.goto(origin + "/studio");
  await shot("entry");
  // Pause on the first arrival commit. A Playwright stability wait can outlast
  // the entire film on software rendering. Interaction tests use real clicks.
  if (benchmark) await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const pause = Array.from(document.querySelectorAll("button")).find(b => b.textContent === "Pause arrival");
      if (pause) {
        observer.disconnect();
        pause.click();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  const start = Date.now();
  await button("Enter the Studio").click();
  await page.locator('.ab-spatial-canvas[data-warmup="done"]').waitFor();
  report.readyMs = Date.now() - start;
  if (benchmark) {
    await button("Resume arrival").waitFor({ timeout: 30000 });
    await shot("arrival");
    await button("Skip intro").click();
    await page.waitForTimeout(3500);
  }
  await page.locator('[data-mode="explore"]').waitFor();
  await shot("desk");
  Object.assign(report, await page.evaluate(async () => {
    const canvas = document.querySelector(".ab-spatial-canvas canvas");
    const gl = canvas.getContext("webgl2");
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const times = [];
    for (let i = 0; i < 25; i++) times.push(await new Promise(resolve => requestAnimationFrame(resolve)));
    return { renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown",
      buffer: [canvas.width, canvas.height], tier: document.querySelector(".ab-spatial-canvas").dataset.quality,
      rafHz: 24000 / (times[24] - times[0]),
      studioBytes: performance.getEntriesByType("resource").filter(e => e.name.includes("/studio/")).reduce((a,b) => a+b.transferSize,0) };
  }));
  console.log(report);
  if (benchmark) {
    await page.reload();
    await button("Enter the Studio").click();
    await page.locator('[data-mode="explore"]').waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem("ab-studio-arrival-v1")), "seen");
    await shot("return");
  } else {
    for (const [width,height] of [[3840,2160],[2560,1440],[1920,1080],[1536,864],[1440,900],[1366,768],[1280,720],[1024,768],[768,1024],[430,932],[390,844],[375,812],[360,800]]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(650);
      await shot("reception-"+width);
    }
    await page.setViewportSize({width:1440,height:900});
    const nav = page.getByRole("navigation", {name:"Studio rooms"});
    for (const label of ["Development","Creative design","AI automation lab","SEO and marketing","Rooftop terrace","Services atelier","Consultation lounge","Portfolio gallery"]) {
      await nav.getByRole("button",{name:label}).click();
      await page.locator("#studio-panel-heading").waitFor();
      await shot(label.replaceAll(" ","-"));
      if (label === "Rooftop terrace") {
        const options = page.getByRole("button", {name:"View options"});
        await options.click();
        const light = page.getByLabel("Harbour light");
        for (const mode of ["day", "golden", "night", "dusk"]) {
          await light.selectOption(mode);
          await page.locator("canvas").first().scrollIntoViewIfNeeded();
          await page.waitForTimeout(600);
          await shot("harbour-" + mode);
        }
        if (await page.evaluate(() => document.fullscreenEnabled)) {
          await button("Enter fullscreen").click();
          await page.waitForFunction(() => !!document.fullscreenElement);
          await shot("fullscreen");
          await options.click();
          await button("Exit fullscreen").click();
          await page.waitForFunction(() => !document.fullscreenElement);
        } else await options.click();
      }
    }
    const picker = page.locator("#studio-project");
    const total = await picker.locator("option").count();
    assert.ok(total > 0);
    for (let i=0; i<total; i++) {
      await picker.selectOption(String(i));
      await page.locator("aside img[loading=eager]").first().evaluate(image => image.decode());
      await page.waitForTimeout(500);
      await shot("project-"+i);
    }
  }
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(out + "/report.json", JSON.stringify(report,null,2));
  await browser.close();
}
