import type { Camera, Object3D } from "three";

type CullableTree = Pick<Object3D, "frustumCulled"> & { traverse(callback: (object: CullableTree) => void): void };

/**
 * Draws every object of a warm-up stage once, before the Studio reports ready.
 *
 * `renderer.compile` links programs but uploads no textures or vertex buffers, and the GPU driver (ANGLE on D3D11)
 * still compiles draw-time shader variants on an object's first draw. Objects outside the warm-up camera are frustum
 * culled, so those first draws used to land in the arrival film as 200-400 ms frames. One render of the real scene
 * and camera into the canvas, with this stage's culling switched off, does that work during loading: same programs,
 * lights, fog and framebuffer format; off-screen objects are clipped, so the frame looks the same.
 */
export function primeStageDraws<S, C extends Camera | object>(renderer: { render(scene: S, camera: C): void }, root: CullableTree, scene: S, camera: C) {
  const culled: CullableTree[] = [];
  root.traverse((object) => { if (object.frustumCulled) { culled.push(object); object.frustumCulled = false; } });
  try {
    renderer.render(scene, camera);
  } finally {
    for (const object of culled) object.frustumCulled = true;
  }
}
