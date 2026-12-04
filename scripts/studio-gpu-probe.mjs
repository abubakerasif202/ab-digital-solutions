// Studio render probe (Phase 4 M0). Local-only; instruments WebGL from the test harness, not the app.
// Usage: npm run build && npm run start -- --port 3100, then
//   CHROMIUM_PATH=<headed chrome.exe> QA_OUTPUT_DIR=<scratch dir> node scripts/studio-gpu-probe.mjs
// Env: QA_BASE_URL (default http://127.0.0.1:3100), PROBE_RUNS (time-to-interactive repeats, default 3),
//      PROBE_HEADLESS=1 to run headless (software WebGL; not a GPU baseline), PROBE_TOUR=0 to time readiness only,
//      PROBE_TAG names the output file, PROBE_VIEWPORT=WxH (default 1440x900), PROBE_ARRIVAL=1 watches the arrival film,
//      PROBE_LEAK=1 adds quality-switch and re-entry cycles with live GPU object counts, plus heap, DOM nodes and
//      listeners after a forced GC; PROBE_REENTRY sets the number of re-entry cycles (default 2).
//      PROBE_INSTRUMENT=0 is the control: no page hooks, re-entry metrics from DevTools only (needs PROBE_LEAK=1).
import { chromium } from "@playwright/test";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { execSync } from "node:child_process";
import path from "node:path";

const base = process.env.QA_BASE_URL || "http://127.0.0.1:3100";
if (!["127.0.0.1", "localhost"].includes(new URL(base).hostname)) throw new Error("Local-only probe.");
if (!process.env.QA_OUTPUT_DIR) throw new Error("Set QA_OUTPUT_DIR to a scratch directory; the probe never writes tracked qa/ files.");
const output = path.resolve(process.env.QA_OUTPUT_DIR);
const runs = Math.max(1, Number(process.env.PROBE_RUNS || 3));
const rooms = ["Reception", "Portfolio gallery", "Services atelier", "Development", "AI automation lab", "SEO and marketing", "Creative design", "Rooftop terrace", "Consultation lounge", "Reception"];
const walkRooms = ["Reception", "Development", "Rooftop terrace"];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const median = (values) => { if (!values.length) return null; const sorted = [...values].sort((a, b) => a - b); return sorted[Math.floor(sorted.length / 2)]; };
const round = (value) => value === null ? null : Math.round(value * 10) / 10;

// Runs in the page before any app script.
// It must not keep anything alive itself: a context reaches its canvas and the removed Studio subtree, so old
// contexts are held only weakly; only probe.gl (the newest context) is strong. PROBE_INSTRUMENT=0 is the control.
function instrument() {
  const probe = { label: "boot", links: [], frames: [], pending: [], contexts: [], timer: null, gl: null };
  window.__probe = probe;
  const known = new WeakSet();
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    const context = getContext.call(this, type, ...args);
    if (context && /webgl2/.test(type) && !known.has(context)) {
      known.add(context);
      probe.contexts.push(new WeakRef(context));
      // Queries of the previous context can never resolve; drop them so they do not pin it.
      probe.pending = [];
      probe.gl = context;
      probe.timer = context.getExtension("EXT_disjoint_timer_query_webgl2");
    }
    return context;
  };
  const proto = WebGL2RenderingContext.prototype;
  const linkProgram = proto.linkProgram;
  // three.js prefixes every shader with SHADER_NAME and light-count defines; keep those as the program inventory.
  const describe = (gl, program) => {
    const source = (gl.getAttachedShaders(program) || []).map((shader) => gl.getShaderSource(shader) || "").join("\n");
    // Light counts are substituted into array sizes, not defined.
    const count = (name) => (source.match(new RegExp(name + "\\[ (\\d+) \\]")) || [])[1] ?? "0";
    const shader = ["PHYSICAL", "STANDARD", "LAMBERT", "PHONG", "TOON", "MATCAP", "BASIC", "DEPTH", "DISTANCE"].find((type) => source.includes("#define " + type)) || (/gl_FragColor|pc_fragColor/.test(source) ? "CUSTOM" : "?");
    const flags = ["USE_MAP", "USE_ENVMAP", "USE_INSTANCING", "USE_SKINNING", "USE_SHADOWMAP", "USE_FOG", "USE_LIGHTMAP", "USE_AOMAP", "USE_TRANSMISSION", "USE_COLOR"].filter((flag) => source.includes("#define " + flag));
    return { shader, point: count("pointLights"), dir: count("directionalLights"), spot: count("spotLights"), flags };
  };
  proto.linkProgram = function (program) {
    let detail = null;
    try { detail = describe(this, program); } catch { /* inventory is best-effort */ }
    probe.links.push({ t: performance.now(), label: probe.label, ...detail });
    return linkProgram.call(this, program);
  };
  let frame = null;
  // Live GPU objects per context: a leak shows as counts that keep growing across identical cycles.
  probe.live = new WeakMap();
  const live = (context) => { if (!probe.live.has(context)) probe.live.set(context, { buffers: 0, textures: 0, programs: 0, vaos: 0 }); return probe.live.get(context); };
  for (const [create, remove, key] of [["createBuffer", "deleteBuffer", "buffers"], ["createTexture", "deleteTexture", "textures"], ["createProgram", "deleteProgram", "programs"], ["createVertexArray", "deleteVertexArray", "vaos"]]) {
    const make = proto[create], destroy = proto[remove];
    proto[create] = function (...args) { const object = make.apply(this, args); if (object) live(this)[key]++; return object; };
    proto[remove] = function (object) { if (object) live(this)[key]--; return destroy.call(this, object); };
  }
  // A program + vertex-array pair drawn for the first time; ANGLE prepares per-draw executables then.
  const ids = new WeakMap();
  let nextId = 1, currentProgram = null, currentVao = null;
  const id = (object) => { if (!object) return 0; if (!ids.has(object)) ids.set(object, nextId++); return ids.get(object); };
  const seen = new Set();
  const useProgram = proto.useProgram;
  proto.useProgram = function (program) { currentProgram = program; return useProgram.call(this, program); };
  const bindVertexArray = proto.bindVertexArray;
  proto.bindVertexArray = function (vao) { currentVao = vao; return bindVertexArray.call(this, vao); };
  const triangles = (mode, count, instances = 1) => (mode === 4 ? Math.floor(count / 3) * instances : 0);
  for (const [name, counter] of [
    ["drawArrays", (mode, first, count) => triangles(mode, count)],
    ["drawElements", (mode, count) => triangles(mode, count)],
    ["drawArraysInstanced", (mode, first, count, instances) => triangles(mode, count, instances)],
    ["drawElementsInstanced", (mode, count, type, offset, instances) => triangles(mode, count, instances)],
  ]) {
    const original = proto[name];
    proto[name] = function (...args) {
      if (frame) {
        frame.draws++; frame.triangles += counter(...args);
        const signature = id(currentProgram) + ":" + id(currentVao);
        if (!seen.has(signature)) { seen.add(signature); frame.firstDraws++; }
      }
      return original.apply(this, args);
    };
  }
  // First-use costs that are not program links: texture and buffer uploads.
  for (const name of ["texImage2D", "texSubImage2D", "texStorage2D", "compressedTexImage2D", "texImage3D", "generateMipmap"]) {
    const original = proto[name];
    proto[name] = function (...args) { if (frame) frame.uploads++; return original.apply(this, args); };
  }
  const bufferData = proto.bufferData;
  proto.bufferData = function (target, data, ...rest) {
    if (frame) frame.bufferBytes += typeof data === "number" ? data : data?.byteLength || 0;
    return bufferData.call(this, target, data, ...rest);
  };
  function collect() {
    const gl = probe.gl, timer = probe.timer;
    if (!gl || !timer) return;
    const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT);
    probe.pending = probe.pending.filter(({ query, record }) => {
      if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return true;
      if (!disjoint) record.gpuMs = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(query);
      return false;
    });
  }
  const requestFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => requestFrame((time) => {
    collect();
    const gl = probe.gl, timer = probe.timer;
    const query = gl && timer && !frame ? gl.createQuery() : null;
    if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
    const record = { t: time, label: probe.label, draws: 0, firstDraws: 0, triangles: 0, uploads: 0, bufferBytes: 0, heapDeltaKB: null, cpuMs: 0, gpuMs: null };
    const outer = frame;
    frame = record;
    // A large negative heap change inside a slow frame points to garbage collection.
    const heapBefore = performance.memory?.usedJSHeapSize;
    const start = performance.now();
    try { callback(time); } finally {
      record.cpuMs = performance.now() - start;
      if (heapBefore !== undefined) record.heapDeltaKB = Math.round((performance.memory.usedJSHeapSize - heapBefore) / 1024);
      frame = outer;
      if (query) {
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        if (record.draws) probe.pending.push({ query, record }); else gl.deleteQuery(query);
      }
      if (record.draws) probe.frames.push(record);
      if (probe.frames.length > 20000) probe.frames.splice(0, 5000);
    }
  });
}

function summarise(frames, links) {
  const cpu = frames.map((frame) => frame.cpuMs);
  const gpu = frames.map((frame) => frame.gpuMs).filter((value) => value !== null);
  return {
    renderedFrames: frames.length,
    programLinks: links.length,
    cpuMsMedian: round(median(cpu)),
    cpuMsMax: round(cpu.length ? Math.max(...cpu) : null),
    framesOver50ms: cpu.filter((value) => value > 50).length,
    gpuMsMedian: round(median(gpu)),
    gpuMsMax: round(gpu.length ? Math.max(...gpu) : null),
    drawsMedian: median(frames.map((frame) => frame.draws)),
    trianglesMedian: median(frames.map((frame) => frame.triangles)),
    // Rendered-frame cadence while the camera moves, for the 60/30 fps targets.
    intervalMsMedian: round(median(frames.slice(1).map((frame, index) => frame.t - frames[index].t))),
    slowest: [...frames].sort((a, b) => b.cpuMs - a.cpuMs).slice(0, 3).map((frame) => ({ cpuMs: round(frame.cpuMs), gpuMs: round(frame.gpuMs), draws: frame.draws, firstDraws: frame.firstDraws, uploads: frame.uploads, bufferKB: Math.round(frame.bufferBytes / 1024), heapDeltaKB: frame.heapDeltaKB })),
  };
}

async function enterStudio(page, { watchArrival = false } = {}) {
  await page.goto(base + "/studio");
  const start = Date.now();
  await page.getByRole("button", { name: "Enter the Studio", exact: true }).click();
  await page.locator(".ab-spatial-canvas[data-warmup='done']").waitFor({ timeout: 120_000 });
  const readyMs = Date.now() - start;
  if (watchArrival) {
    // The film hands over to the welcome ("intro") state, which waits for the visitor.
    await page.evaluate(() => { window.__probe.label = "arrival"; });
    await page.locator("[data-mode='intro'], [data-mode='explore']").waitFor({ timeout: 120_000 });
    await page.evaluate(() => { window.__probe.label = "boot"; });
    await page.getByRole("button", { name: "Start exploring" }).click({ timeout: 5_000 }).catch(() => page.keyboard.press("Escape"));
  } else await page.getByRole("button", { name: "Skip intro" }).click({ timeout: 60_000 }).catch(() => {});
  await page.locator("[data-mode='explore']").waitFor({ timeout: 60_000 });
  return readyMs;
}

// Repeated quality switches and studio re-entry must return to the same live GPU object counts. Progress is saved
// after every snapshot; a cycle that fails records where and in what state instead of discarding the run.
async function leakCycles(page, save) {
  // DevTools metrics after a forced collection: DOM nodes and listeners separate retained UI from GPU caches.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  // Live instances after a forced GC, found from the heap rather than from page hooks: an old renderer that is still
  // reachable keeps its WebGL2RenderingContext, and that context keeps its (detached) canvas.
  const reachable = async (constructor) => {
    const group = "probe-reachable";
    try {
      const { result } = await cdp.send("Runtime.evaluate", { expression: `${constructor}.prototype`, objectGroup: group });
      const { objects } = await cdp.send("Runtime.queryObjects", { prototypeObjectId: result.objectId, objectGroup: group });
      const { result: length } = await cdp.send("Runtime.callFunctionOn", { objectId: objects.objectId, functionDeclaration: "function () { return this.length; }", returnByValue: true, objectGroup: group });
      return length.value;
    } finally { await cdp.send("Runtime.releaseObjectGroup", { objectGroup: group }); }
  };
  const snapshot = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    const reachableContexts = await reachable("WebGL2RenderingContext");
    const reachableCanvases = await reachable("HTMLCanvasElement");
    await cdp.send("HeapProfiler.collectGarbage");
    const { metrics } = await cdp.send("Performance.getMetrics");
    const metric = (name) => metrics.find((entry) => entry.name === name)?.value ?? null;
    const page_ = await page.evaluate((instrumented) => {
      const canvases = document.querySelectorAll("canvas").length;
      if (!instrumented) return { canvases };
      const probe = window.__probe;
      const old = probe.contexts.slice(0, -1).map((ref) => ref.deref()).filter(Boolean);
      return { ...probe.live.get(probe.gl), contextsCreated: probe.contexts.length, oldContextsAlive: old.length, lostOld: old.every((context) => context.isContextLost()), canvases };
    }, instrumented);
    return { ...page_, reachableContexts, reachableCanvases, heapMB: round(metric("JSHeapUsedSize") / 1048576), nodes: metric("Nodes"), listeners: metric("JSEventListeners"), documents: metric("Documents") };
  };
  const reentries = Math.max(1, Number(process.env.PROBE_REENTRY || 2));
  const result = { entry: await snapshot(), quality: [], reentry: [] };
  await save(result);
  if (instrumented) await label(page, "leak");
  await page.getByRole("button", { name: "View options" }).click();
  for (let cycle = 0; cycle < 5; cycle++) {
    await page.getByLabel("Graphics quality").selectOption("low"); await wait(1500);
    await page.getByLabel("Graphics quality").selectOption("ultra"); await wait(1500);
    result.quality.push(await snapshot());
    await save(result);
  }
  for (let cycle = 0; cycle < reentries; cycle++) {
    const started = Date.now();
    try {
      await page.getByRole("link", { name: "Back to website" }).click();
      await page.waitForURL(/\/$/); await wait(1500);
      await page.getByRole("link", { name: "Virtual Studio", exact: true }).first().click();
      await page.getByRole("button", { name: "Enter the Studio", exact: true }).click();
      await page.locator(".ab-spatial-canvas[data-warmup='done']").waitFor({ timeout: 120_000 });
      const readyMs = Date.now() - started;
      await page.getByRole("button", { name: "Skip intro" }).click({ timeout: 60_000 }).catch(() => {});
      await page.locator("[data-mode='explore']").waitFor({ timeout: 60_000 });
      await wait(2000);
      result.reentry.push({ ...(await snapshot()), readyMs });
      await save(result);
    } catch (error) {
      const state = await page.evaluate(() => ({
        path: location.pathname,
        mode: document.querySelector("[data-mode]")?.getAttribute("data-mode") ?? null,
        warmup: document.querySelector(".ab-spatial-canvas")?.getAttribute("data-warmup") ?? null,
        canvases: document.querySelectorAll("canvas").length,
        contextLost: document.querySelector(".ab-spatial-canvas canvas")?.getContext("webgl2")?.isContextLost() ?? null,
      })).catch(() => null);
      const screenshot = path.join(output, `studio-gpu-probe-${report.tag || report.commit || "unknown"}-failure-cycle${cycle + 1}.png`);
      await page.screenshot({ path: screenshot }).catch(() => {});
      result.failure = { cycle: cycle + 1, afterMs: Date.now() - started, message: String(error.message).split("\n")[0], state, screenshot, pageErrors: [...errors] };
      await save(result);
      break;
    }
  }
  return result;
}

const instrumented = process.env.PROBE_INSTRUMENT !== "0";
const label = (page, value) => page.evaluate((next) => { window.__probe.label = next; }, value);

await mkdir(output, { recursive: true });
const headless = process.env.PROBE_HEADLESS === "1";
const [viewportWidth, viewportHeight] = (process.env.PROBE_VIEWPORT || "1440x900").split("x").map(Number);
const watchArrival = process.env.PROBE_ARRIVAL === "1";
// Each run launches a fresh browser profile, so shader and HTTP caches start cold like a first visit.
async function openPage() {
  const browser = await chromium.launch({ headless, executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--ignore-gpu-blocklist", "--enable-precise-memory-info", "--js-flags=--expose-gc"] });
  const context = await browser.newContext({ viewport: { width: viewportWidth, height: viewportHeight }, reducedMotion: "no-preference" });
  if (instrumented) await context.addInitScript(instrument);
  await context.route("**/va.vercel-scripts.com/**", (route) => route.fulfill({ status: 200, body: "" }));
  await context.route("**/api/analytics", (route) => route.fulfill({ status: 204 }));
  await context.route("**/api/contact", (route) => route.fulfill({ json: { ok: true } }));
  return { browser, page: await context.newPage() };
}
const errors = [];
const report = { base, capturedAt: new Date().toISOString(), instrumented, headless, viewport: `${viewportWidth}x${viewportHeight}`, watchArrival, tag: process.env.PROBE_TAG || null };
try {
  report.commit = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  report.dirty = execSync("git status --porcelain -- app", { encoding: "utf8" }).trim().length > 0;
} catch { report.commit = null; }

const reportFile = path.join(output, `studio-gpu-probe-${report.tag || report.commit || "unknown"}.json`);
// Written after every leak snapshot, so an interrupted run keeps the cycles it completed.
const savePartial = async (leak) => { report.leak = leak; await writeFile(`${reportFile}.partial`, JSON.stringify(report, null, 2)); };

// Time to interactive: "Enter the Studio" until every warmup stage has committed.
report.readyMs = [];
for (let run = 0; run < runs; run++) {
  const { browser, page } = await openPage();
  report.browser = browser.version();
  page.on("pageerror", (error) => errors.push(error.message));
  report.readyMs.push(await enterStudio(page, { watchArrival: watchArrival && run === runs - 1 }));
  // Deterministic warmup work: programs linked before the studio reported ready.
  if (instrumented) (report.linksBeforeReady ??= []).push(await page.evaluate(() => window.__probe.links.filter((link) => link.label === "boot").length));
  // Control: no page hooks at all, only the re-entry cycles measured from DevTools.
  if (run === runs - 1 && !instrumented && process.env.PROBE_LEAK === "1") report.leak = await leakCycles(page, savePartial);
  if (run === runs - 1 && instrumented && process.env.PROBE_TOUR !== "0") {
    report.renderer = await page.evaluate(() => {
      const gl = window.__probe.gl;
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      return {
        renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null, gpuTimer: Boolean(window.__probe.timer),
        dpr: window.devicePixelRatio, drawingBuffer: gl ? `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}` : null,
        tier: document.querySelector(".ab-spatial-canvas")?.getAttribute("data-quality") ?? null, userAgent: navigator.userAgent,
      };
    });
    const segment = async (name) => page.evaluate((current) => ({
      frames: window.__probe.frames.filter((frame) => frame.label === current),
      links: window.__probe.links.filter((link) => link.label === current),
    }), name);
    if (watchArrival) { const { frames, links } = await segment("arrival"); report.arrival = summarise(frames, links); }
    // Everything after warmup is the steady state that M1 targets.
    await page.evaluate(() => { window.__probe.links.length = 0; window.__probe.frames.length = 0; window.__probe.label = "settle"; });
    // Idle on the first view: any background preparation shows up here, separate from the tour.
    await wait(4000);
    { const { frames, links } = await segment("settle"); report.settle = summarise(frames, links); }
    const nav = page.getByRole("navigation", { name: "Studio rooms" });
    report.rooms = [];
    for (const [index, room] of rooms.entries()) {
      const tag = `tour:${index + 1}:${room}`;
      await label(page, tag);
      await nav.getByRole("button", { name: room }).click();
      await wait(3500);
      const { frames, links } = await page.evaluate((current) => ({
        frames: window.__probe.frames.filter((frame) => frame.label === current),
        links: window.__probe.links.filter((link) => link.label === current),
      }), tag);
      report.rooms.push({ room, ...summarise(frames, links), linked: links.map(({ shader, point, dir, flags }) => [shader, `P${point}`, `D${dir}`, ...(flags || [])].join(" ")) });
    }
    report.walks = [];
    for (const room of walkRooms) {
      await nav.getByRole("button", { name: room }).click();
      await wait(3500);
      await label(page, "walk:" + room);
      await page.getByRole("button", { name: "View options" }).click();
      await page.getByRole("button", { name: "Free exploration" }).click();
      await page.keyboard.down("ArrowUp");
      await wait(1500);
      await page.keyboard.up("ArrowUp");
      await wait(500);
      const { frames, links } = await page.evaluate((current) => ({
        frames: window.__probe.frames.filter((frame) => frame.label === current),
        links: window.__probe.links.filter((link) => link.label === current),
      }), "walk:" + room);
      report.walks.push({ room, ...summarise(frames, links), linked: links.map(({ shader, point, dir, flags }) => [shader, `P${point}`, `D${dir}`, ...(flags || [])].join(" ")) });
      await page.keyboard.press("Escape");
      await wait(500);
    }
    if (process.env.PROBE_LEAK === "1") report.leak = await leakCycles(page, savePartial);
  }
  await browser.close();
}
report.readyMsMedian = median(report.readyMs);
report.rooms ??= []; report.walks ??= [];
report.totals = {
  programLinksAfterWarmup: [...report.rooms, ...report.walks].reduce((sum, row) => sum + row.programLinks, 0),
  framesOver50ms: [...report.rooms, ...report.walks].reduce((sum, row) => sum + row.framesOver50ms, 0),
  settleFramesOver50ms: report.settle?.framesOver50ms ?? null,
  arrivalFramesOver50ms: report.arrival?.framesOver50ms ?? null,
};
report.pageErrors = errors;
report.conditions = "Browser-side WebGL instrumentation. GPU ms comes from EXT_disjoint_timer_query_webgl2 when exposed; otherwise null. Not a controlled benchmark on a contended machine.";
const file = reportFile;
await writeFile(file, JSON.stringify(report, null, 2));
await rm(`${file}.partial`, { force: true });
console.log(JSON.stringify({ file, renderer: report.renderer, readyMs: report.readyMs, totals: report.totals, errors: errors.length, leakFailure: report.leak?.failure ?? null }));
// A failed cycle is a failed run, even though its evidence is kept.
if (report.leak?.failure) process.exitCode = 1;
