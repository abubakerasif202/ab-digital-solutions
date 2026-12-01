import assert from "node:assert/strict";
import test from "node:test";
import { disposeAfterNextFrames } from "../app/studio/world/deferred-dispose.ts";

function harness(initial = "visible") {
  const queue = [], listeners = new Set(), disposed = [];
  const page = {
    visibilityState: initial,
    addEventListener: (type, listener) => { assert.equal(type, "visibilitychange"); listeners.add(listener); },
    removeEventListener: (type, listener) => { listeners.delete(listener); },
  };
  return {
    page, disposed, listeners,
    items: () => [{ dispose: () => disposed.push("geometry") }, { dispose: () => disposed.push("material") }],
    requestFrame: (callback) => queue.push(callback),
    frame: () => queue.splice(0).forEach((callback) => callback()),
    hide: () => { page.visibilityState = "hidden"; [...listeners].forEach((listener) => listener()); },
  };
}

test("quality rebuilds free the previous level only after two frames on a visible page", () => {
  const h = harness();
  const items = h.items();
  disposeAfterNextFrames(items, h.requestFrame, h.page);
  items.length = 0; // the caller's list may be reused or cleared immediately
  assert.deepEqual(h.disposed, []);
  h.frame(); assert.deepEqual(h.disposed, []);
  h.frame(); assert.deepEqual(h.disposed, ["geometry", "material"]);
  h.frame(); assert.deepEqual(h.disposed, ["geometry", "material"]);
  assert.equal(h.listeners.size, 0, "visibility listener removed after release");
});

test("a long main-thread stall cannot release early: only frames or hiding the page do", async () => {
  const h = harness();
  disposeAfterNextFrames(h.items(), h.requestFrame, h.page);
  await new Promise((resolve) => setTimeout(resolve, 50)); // no timer path exists
  assert.deepEqual(h.disposed, []);
});

test("an already hidden page frees immediately, because animation frames are paused", () => {
  const h = harness("hidden");
  disposeAfterNextFrames(h.items(), h.requestFrame, h.page);
  assert.deepEqual(h.disposed, ["geometry", "material"]);
  h.frame(); h.frame();
  assert.deepEqual(h.disposed, ["geometry", "material"], "never disposed twice");
});

test("hiding the page while disposal is pending frees once, and resumed frames do nothing", () => {
  const h = harness();
  disposeAfterNextFrames(h.items(), h.requestFrame, h.page);
  h.frame();
  h.hide();
  assert.deepEqual(h.disposed, ["geometry", "material"]);
  h.frame(); h.frame();
  assert.deepEqual(h.disposed, ["geometry", "material"]);
  assert.equal(h.listeners.size, 0);
});
