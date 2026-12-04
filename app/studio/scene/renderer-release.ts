import { DataTexture, type BufferGeometry, type Material, type Object3D, type Texture } from "three";

/**
 * Studio GPU resource ownership.
 *
 * A three r185 renderer adds a `dispose` listener to every texture, material and geometry it uses, and
 * `renderer.dispose()` (which React Three Fiber calls on unmount) does not remove them. Upstream fixed textures and
 * geometries in r187 (mrdoob/three.js#34529, #34530), not materials, and r187 drops the CubeUV environment format
 * the Studio's baked lighting uses. A resource that outlives one visit, such as a cached glTF model, a cached
 * texture or three's module-level DFG LUT, therefore kept every previous renderer reachable, with its WebGL
 * context, its canvas and the removed Studio DOM (+~440 nodes per visit).
 *
 * The Studio owns its scene and its loader caches. When its last live renderer is released they are disposed:
 * that frees their GPU copies and removes every renderer's listener, while the objects stay cached and reusable,
 * so the next renderer uploads them again (as it already had to, with a new context). Textures three owns and
 * other renderers may use, reached only through a renderer's uniforms (the DFG LUT), are never disposed: only
 * the released renderer's own listener is removed.
 */

type Resource = Texture | Material | BufferGeometry;
type Uniforms = Record<string, { value?: unknown } | undefined>;
type DisposeListener = (event: { target: unknown }) => void;
/** The parts of a WebGLRenderer this module uses. */
export type ReleasableRenderer = {
  initTexture(texture: Texture): void;
  properties: { get(object: object): unknown };
};

// Held weakly: a cache entry the Studio clears (failure retry) is collected, and an unreachable resource cannot
// keep a renderer alive anyway.
const owned: WeakRef<Resource>[] = [];
const known = new WeakSet<object>();
let liveRenderers = 0;

const isTexture = (value: unknown): value is Texture => (value as Texture | null | undefined)?.isTexture === true;
const own = (resource: Resource) => { if (!known.has(resource)) { known.add(resource); owned.push(new WeakRef(resource)); } };

function addMaterial(material: Material, add: (resource: Resource) => void) {
  add(material);
  for (const value of Object.values(material)) if (isTexture(value)) add(value);
  const uniforms = (material as { uniforms?: Uniforms }).uniforms;
  if (uniforms) for (const uniform of Object.values(uniforms)) if (isTexture(uniform?.value)) add(uniform.value);
}

function collect(root: Object3D, add: (resource: Resource) => void) {
  root.traverse((object) => {
    const { geometry, material, skeleton } = object as Partial<{ geometry: BufferGeometry; material: Material | Material[]; skeleton: { boneTexture: Texture | null } }>;
    if (geometry?.isBufferGeometry) add(geometry);
    if (material) for (const entry of Array.isArray(material) ? material : [material]) addMaterial(entry, add);
    if (skeleton?.boneTexture) add(skeleton.boneTexture);
  });
  const { environment, background } = root as Partial<{ environment: unknown; background: unknown }>;
  if (isTexture(environment)) add(environment);
  if (isTexture(background)) add(background);
}

/** Records cached Studio assets (glTF scenes, loaded textures) that outlive one visit. Safe to call every render. */
export function registerStudioResources(root: Object3D | Texture | readonly Texture[]) {
  if (isTexture(root)) own(root);
  else if (Array.isArray(root)) for (const texture of root as readonly Texture[]) own(texture);
  else if (!known.has(root)) { known.add(root); collect(root as Object3D, own); }
}

function ownedResources() {
  const resources = new Set<Resource>();
  for (let index = owned.length - 1; index >= 0; index--) {
    const resource = owned[index].deref();
    if (resource) resources.add(resource); else owned.splice(index, 1);
  }
  return resources;
}

/** This renderer's texture `dispose` listener, found by letting it initialise a 1×1 probe texture. */
function captureTextureListener(renderer: ReleasableRenderer) {
  const probe = new DataTexture(new Uint8Array(4), 1, 1);
  probe.needsUpdate = true;
  let listener: DisposeListener | undefined;
  const add = probe.addEventListener;
  // An own property on this probe only; three's prototypes are untouched.
  probe.addEventListener = function (this: DataTexture, type: string, fn: DisposeListener) {
    if (type === "dispose") listener = fn;
    return (add as (type: string, fn: DisposeListener) => void).call(this, type, fn);
  } as typeof probe.addEventListener;
  try { renderer.initTexture(probe); } catch { /* A lost context has nothing to capture; disposal still runs. */ }
  probe.dispose();
  return listener;
}

/** Call when a Studio renderer is created; release it with the scene when the renderer unmounts. */
export function acquireStudioRenderer(renderer: ReleasableRenderer) {
  liveRenderers++;
  const textureListener = captureTextureListener(renderer);
  let released = false;
  return {
    release(scene: Object3D) {
      if (released) return;
      released = true;
      liveRenderers--;
      const resources = ownedResources();
      collect(scene, (resource) => resources.add(resource));
      if (textureListener) {
        for (const resource of resources) {
          if (!(resource as Material).isMaterial) continue;
          const uniforms = (renderer.properties.get(resource) as { uniforms?: Uniforms } | undefined)?.uniforms;
          if (!uniforms) continue;
          for (const uniform of Object.values(uniforms)) {
            const value = uniform?.value;
            if (isTexture(value) && !resources.has(value)) (value.removeEventListener as (type: string, fn: DisposeListener) => void).call(value, "dispose", textureListener);
          }
        }
      }
      // A renderer still live (an overlapping visit) keeps these; the last release clears every listener at once.
      if (liveRenderers === 0) for (const resource of resources) resource.dispose();
    },
  };
}
