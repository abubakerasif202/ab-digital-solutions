import { Mesh, Raycaster, SkinnedMesh, type Object3D } from "three";

/** Only visible solid set pieces hide wayfinding labels. Cast can walk past without flickering them. */
export function collectHotspotOccluders(root: Object3D, results: Object3D[]) {
  results.length = 0;
  root.traverseVisible((object) => {
    if (!(object instanceof Mesh) || object instanceof SkinnedMesh || object.userData.studioOcclusion === false) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (materials.some((material) => material.visible && (!material.transparent || material.opacity >= .9))) results.push(object);
  });
}

/**
 * Occlusion raycasts walk every triangle of the large merged meshes whose bounds contain the camera, so a
 * burst of labels testing on the same frame used up most of a 16.7 ms frame during camera moves. Share one
 * occluder list per frame and cap the raycasts per frame; each label is still rechecked every `interval`
 * frames when the budget allows.
 */
export function createOcclusionScheduler(budget = 2, interval = 4) {
  let frame = -1, used = 0, collectedFor = -1;
  const list: Object3D[] = [];
  return {
    take(currentFrame: number, lastTestedAt: number | undefined) {
      if (currentFrame !== frame) { frame = currentFrame; used = 0; }
      if (lastTestedAt !== undefined && currentFrame - lastTestedAt < interval) return false;
      if (used >= budget) return false;
      used++;
      return true;
    },
    occluders(currentFrame: number, root: Object3D) {
      if (collectedFor !== currentFrame) { collectHotspotOccluders(root, list); collectedFor = currentFrame; }
      return list;
    },
  };
}

type HotspotOcclusion = { scheduler: ReturnType<typeof createOcclusionScheduler>; ray: Raycaster };
const occlusionByScene = new WeakMap<Object3D, HotspotOcclusion>();

/**
 * Occlusion state for one Studio scene, shared by its labels. Module-level state kept the last visit's meshes
 * (and through R3F's instance state, its renderer and DOM) alive after leaving; this lives only as long as the scene.
 */
export function hotspotOcclusionFor(scene: Object3D) {
  let occlusion = occlusionByScene.get(scene);
  if (!occlusion) { occlusion = { scheduler: createOcclusionScheduler(), ray: new Raycaster() }; occlusionByScene.set(scene, occlusion); }
  return occlusion;
}
