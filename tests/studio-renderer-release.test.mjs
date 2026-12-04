import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { acquireStudioRenderer, registerStudioResources } from "../app/studio/scene/renderer-release.ts";

// Stand-in for a WebGLRenderer: like three's WebGLTextures/WebGLRenderer it adds one `dispose` listener per
// renderer to every texture, material and geometry it uses, and keeps per-material uniforms in `properties`.
function fakeRenderer() {
  // three's listeners remove themselves when the resource is disposed.
  const onDispose = (event) => event.target.removeEventListener("dispose", onDispose);
  const uniforms = new Map();
  return {
    onDispose,
    use(...resources) { for (const resource of resources) resource.addEventListener("dispose", onDispose); },
    initTexture(texture) { texture.addEventListener("dispose", onDispose); },
    properties: { get: (material) => { if (!uniforms.has(material)) uniforms.set(material, {}); return uniforms.get(material); } },
  };
}
const listeners = (resource) => resource._listeners?.dispose?.length ?? 0;
const disposals = (resource) => { let count = 0; resource.addEventListener("dispose", () => count++); return () => count; };

function studioScene() {
  const scene = new THREE.Scene();
  const map = new THREE.Texture();
  const material = new THREE.MeshStandardMaterial({ map });
  const shaderTexture = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  const shader = new THREE.ShaderMaterial({ uniforms: { glow: { value: shaderTexture } } });
  const geometry = new THREE.BufferGeometry();
  scene.add(new THREE.Mesh(geometry, material), new THREE.Mesh(new THREE.BufferGeometry(), shader));
  scene.environment = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  return { scene, map, material, shaderTexture, shader, geometry };
}

test("releasing the last Studio renderer disposes the resources its scene and the Studio caches share", () => {
  const { scene, map, material, shaderTexture, shader, geometry } = studioScene();
  const cachedModel = new THREE.Group();
  const cachedMaterial = new THREE.MeshStandardMaterial({ normalMap: new THREE.Texture() });
  cachedModel.add(new THREE.Mesh(new THREE.BufferGeometry(), cachedMaterial));
  const cachedTexture = new THREE.Texture();
  registerStudioResources(cachedModel);
  registerStudioResources([cachedTexture]);
  const renderer = fakeRenderer();
  const lease = acquireStudioRenderer(renderer);
  const shared = [map, material, shaderTexture, shader, geometry, scene.environment, cachedMaterial, cachedMaterial.normalMap, cachedModel.children[0].geometry, cachedTexture];
  renderer.use(...shared);
  const counts = shared.map(disposals);
  lease.release(scene);
  assert.deepEqual(shared.map(listeners), shared.map(() => 1), "only the disposal counters remain");
  assert.deepEqual(counts.map((count) => count()), shared.map(() => 1));
  // Releasing twice must not dispose again.
  lease.release(scene);
  assert.deepEqual(counts.map((count) => count()), shared.map(() => 1));
});

test("a renderer released while another Studio renderer is live leaves shared resources in use", () => {
  const { scene, map, material, geometry } = studioScene();
  const previous = fakeRenderer(), next = fakeRenderer();
  const previousLease = acquireStudioRenderer(previous);
  const nextLease = acquireStudioRenderer(next);
  previous.use(map, material, geometry);
  next.use(map, material, geometry);
  const counts = [map, material, geometry].map(disposals);
  previousLease.release(scene);
  assert.deepEqual(counts.map((count) => count()), [0, 0, 0], "the live renderer keeps its GPU copies");
  nextLease.release(scene);
  // The last release clears every renderer's listener, including the one released earlier.
  assert.deepEqual([map, material, geometry].map(listeners), [1, 1, 1]);
  assert.deepEqual(counts.map((count) => count()), [1, 1, 1]);
});

test("three-owned textures reached through a renderer's uniforms lose only that renderer's listener", () => {
  const { scene, material } = studioScene();
  const lut = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  const other = fakeRenderer();
  other.use(lut);
  const renderer = fakeRenderer();
  const lease = acquireStudioRenderer(renderer);
  renderer.properties.get(material).uniforms = { dfgLUT: { value: lut } };
  renderer.use(material, lut);
  const disposed = disposals(lut);
  lease.release(scene);
  assert.equal(disposed(), 0, "a texture another renderer may use is never disposed");
  assert.deepEqual(lut._listeners.dispose.slice(0, 1), [other.onDispose]);
  assert.equal(listeners(lut), 2, "the other renderer's listener and the counter remain");
});
