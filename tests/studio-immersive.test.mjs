import assert from "node:assert/strict";
import { test } from "node:test";
import { moveVisitor, isWalkable, walkAnchor } from "../app/studio/world/sim/walk.ts";
import { initialStudioState, studioReducer } from "../app/studio/studio-state.ts";

test("reduced motion enters the live studio without starting the cinematic", () => {
  const loading = studioReducer(initialStudioState, { type: "enter", reduced: true });
  assert.equal(loading.mode, "loading");
  const ready = studioReducer(loading, { type: "ready" });
  assert.equal(ready.mode, "explore");
  assert.equal(ready.still, false);
});

test("walking cannot cross glazing, walls or furniture, but can pass through the entrance", () => {
  assert.ok(moveVisitor({ x: 0, z: 8 }, { x: 0, z: 2 }).z > 9.3);
  assert.ok(moveVisitor({ x: 4, z: 8 }, { x: 0, z: 2 }).z < 9);
  assert.ok(moveVisitor({ x: -8, z: 4 }, { x: -20, z: 0 }).x >= -10.7);
  assert.equal(isWalkable({ x: 5.6, z: 4.3 }), false);
  assert.ok(moveVisitor({ x: -5, z: 5.5 }, { x: 0, z: -1.5 }).z >= 4.98);
  assert.ok(moveVisitor({ x: 0, z: 10 }, { x: 0, z: 20 }).z < 12);
});

test("every existing room has a safe walk spawn", () => {
  for (const area of ["reception", "services", "gallery", "consultation"]) {
    assert.ok(isWalkable(walkAnchor(area)), area);
  }
  assert.ok(isWalkable(walkAnchor("reception", true)));
});

test("the arrival can pause, resume and replay without mounting another scene", () => {
  const arriving = studioReducer({ ...initialStudioState, mode: "loading" }, { type: "ready" });
  const paused = studioReducer(arriving, { type: "arrivalPause" });
  assert.equal(paused.arrivalPaused, true);
  assert.equal(studioReducer(paused, { type: "arrive" }).mode, "arrival");
  const resumed = studioReducer(paused, { type: "arrivalPause" });
  assert.equal(resumed.arrivalPaused, false);
  const finished = studioReducer(resumed, { type: "arrive" });
  const replay = studioReducer(finished, { type: "replay" });
  assert.equal(replay.mode, "arrival");
  assert.equal(replay.shot, finished.shot + 1);
});

test("all nine headquarters destinations are included in the guided tour", async () => {
  const { areaOrder } = await import("../app/studio/studio-state.ts");
  assert.deepEqual(areaOrder, ["reception", "gallery", "services", "development", "automation", "marketing", "creative", "rooftop", "consultation"]);
  let state = studioReducer(initialStudioState, { type: "tour" });
  for (const area of areaOrder) {
    assert.equal(state.area, area);
    state = studioReducer(state, { type: "advance" });
  }
  assert.equal(state.tour, false);
  assert.equal(state.panel, true);
});

test("Ultra raises the GPU budget without defeating the software rasterizer limit", async () => {
  const { tierConfig, canvasPixelRatio, stepDownTier } = await import("../app/studio/world/sim/quality.ts");
  assert.ok(tierConfig.ultra.dpr > tierConfig.high.dpr);
  assert.equal(stepDownTier("ultra"), "high");
  const viewport = { width: 1920, height: 1080, deviceDpr: 2, tier: "ultra" };
  assert.ok(canvasPixelRatio({ ...viewport, software: false }) > 1.25);
  assert.ok(canvasPixelRatio({ ...viewport, software: true }) < .25);
});

