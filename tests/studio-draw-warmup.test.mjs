import assert from "node:assert/strict";
import test from "node:test";
import { primeStageDraws } from "../app/studio/scene/draw-warmup.ts";

function node(frustumCulled, children = []) {
  return { frustumCulled, children, traverse(fn) { fn(this); for (const child of this.children) child.traverse(fn); } };
}

test("one render of the real scene draws every stage object, then culling is restored", () => {
  const culled = node(true), unculled = node(false), root = node(true, [culled, node(true, [unculled])]);
  const scene = {}, camera = {};
  const seen = [];
  const renderer = { render: (s, c) => { seen.push([s, c, root.frustumCulled, culled.frustumCulled, unculled.frustumCulled]); } };
  primeStageDraws(renderer, root, scene, camera);
  assert.deepEqual(seen, [[scene, camera, false, false, false]]);
  assert.equal(root.frustumCulled, true);
  assert.equal(culled.frustumCulled, true);
  assert.equal(unculled.frustumCulled, false);
});

test("culling is restored when the render throws", () => {
  const child = node(true), root = node(true, [child]);
  const renderer = { render: () => { throw new Error("context lost"); } };
  assert.throws(() => primeStageDraws(renderer, root, {}, {}), /context lost/);
  assert.equal(root.frustumCulled, true);
  assert.equal(child.frustumCulled, true);
});
