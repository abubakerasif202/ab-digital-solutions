import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { collectHotspotOccluders, createOcclusionScheduler, hotspotOcclusionFor } from "../app/studio/scene/hotspot-occlusion.ts";

test("each Studio scene has its own occlusion state, so a later visit never holds the previous scene's meshes", () => {
  const previous = new THREE.Scene(), next = new THREE.Scene();
  const oldMesh = new THREE.Mesh(), newMesh = new THREE.Mesh();
  previous.add(oldMesh); next.add(newMesh);
  const before = hotspotOcclusionFor(previous);
  assert.equal(hotspotOcclusionFor(previous), before);
  assert.deepEqual(before.scheduler.occluders(1, previous), [oldMesh]);
  const after = hotspotOcclusionFor(next);
  assert.notEqual(after, before);
  assert.notEqual(after.ray, before.ray);
  assert.deepEqual(after.scheduler.occluders(1, next), [newMesh]);
});

test("occlusion raycasts are budgeted per frame and each label is still rechecked every few frames", () => {
  const scheduler = createOcclusionScheduler(2, 4);
  // Five labels due on the same frame: only two raycast, the rest wait instead of bursting.
  assert.deepEqual([0, 1, 2, 3, 4].map(() => scheduler.take(10, undefined)), [true, true, false, false, false]);
  // A new frame restores the budget; a label tested on frame 10 is not due again until frame 14.
  assert.equal(scheduler.take(11, 10), false);
  assert.equal(scheduler.take(11, undefined), true);
  assert.equal(scheduler.take(13, 10), false);
  assert.equal(scheduler.take(14, 10), true);
});

test("the occluder list is collected once per frame and shared by every label", () => {
  const scheduler = createOcclusionScheduler(3, 4);
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh());
  let traversals = 0;
  const traverseVisible = scene.traverseVisible.bind(scene);
  scene.traverseVisible = (callback) => { traversals++; return traverseVisible(callback); };
  const first = scheduler.occluders(5, scene);
  const second = scheduler.occluders(5, scene);
  assert.equal(first, second);
  assert.equal(first.length, 1);
  assert.equal(traversals, 1);
  scheduler.occluders(6, scene);
  assert.equal(traversals, 2);
});

test("hotspot occlusion retains solid visible set pieces, not skinned cast or glass", () => {
  const scene = new THREE.Scene();
  const solid = new THREE.Mesh();
  const glass = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ transparent: true, opacity: .12 }));
  const cast = new THREE.SkinnedMesh();
  const hidden = new THREE.Group();
  hidden.visible = false;
  hidden.add(new THREE.Mesh());
  scene.add(solid, glass, cast, hidden, new THREE.Points());
  const result = [glass];
  collectHotspotOccluders(scene, result);
  assert.deepEqual(result, [solid]);
  solid.visible = false;
  collectHotspotOccluders(scene, result);
  assert.deepEqual(result, []);
});
