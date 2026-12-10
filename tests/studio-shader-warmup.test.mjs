import assert from "node:assert/strict";
import test from "node:test";
import { compileStageShaders } from "../app/studio/scene/shader-warmup.ts";

function harness({ extension = true } = {}) {
  const frames = new Map();
  let id = 0, complete = false, disposed = false, lost = false, reads = 0, syncChecks = 0;
  const program = {};
  const context = {
    getExtension: () => extension ? { COMPLETION_STATUS_KHR: 123 } : null,
    isContextLost: () => lost,
    // A synchronous round trip: the browser waits for the GPU process to finish all queued work.
    isProgram: (value) => { syncChecks++; return !disposed && value === program; },
    getProgramParameter: () => { reads++; return complete; },
  };
  const root = {}, camera = {}, scene = {};
  const entry = { program };
  const renderer = { compile: (...args) => assert.deepEqual(args, [root, camera, scene]), getContext: () => context, info: { programs: [entry] } };
  return {
    start: () => compileStageShaders(renderer, root, camera, scene, (fn) => { frames.set(++id, fn); return id; }, (key) => frames.delete(key)),
    frame: () => { const pending = [...frames.values()]; frames.clear(); pending.forEach((fn) => fn()); },
    finish: () => { complete = true; },
    // three r185 releaseProgram: the entry leaves renderer.info.programs before the GL program is deleted.
    dispose: () => { disposed = true; renderer.info.programs.splice(renderer.info.programs.indexOf(entry), 1); },
    lose: () => { lost = true; }, reads: () => reads, syncChecks: () => syncChecks,
  };
}
test("shader gate waits for actual KHR completion without blocking", async () => {
  const h = harness(), job = h.start();
  let ready = false; void job.ready.then(() => { ready = true; });
  h.frame(); await Promise.resolve(); assert.equal(ready, false);
  h.finish(); h.frame(); await job.ready; assert.equal(ready, true);
});
test("polling makes no synchronous program checks", async () => {
  const h = harness(), job = h.start();
  for (let frame = 0; frame < 5; frame++) h.frame();
  h.finish(); h.frame(); await job.ready;
  assert.equal(h.syncChecks(), 0);
});
test("teardown cancels native status reads before disposed material polling", async () => {
  for (const beforeFirstPoll of [true, false]) {
    const h = harness(), job = h.start();
    if (!beforeFirstPoll) h.frame();
    const before = h.reads(); job.cancel(); h.dispose(); h.frame();
    await job.ready; assert.equal(h.reads(), before);
  }
});
test("active context loss rejects through the caller", async () => {
  const h = harness(), job = h.start();
  const rejection = assert.rejects(job.ready, /context lost/);
  h.lose(); h.frame(); await rejection;
});
test("a program released mid-warmup (quality change, StrictMode replay) is skipped, not fatal", async () => {
  const h = harness(), job = h.start();
  h.dispose(); h.frame(); await job.ready;
});
test("absent parallel-shader support remains usable without blocking status queries", async () => {
  const h = harness({ extension: false }), job = h.start();
  h.frame(); await job.ready; assert.equal(h.reads(), 0);
});
