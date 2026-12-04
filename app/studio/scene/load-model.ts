import { useTexture } from "@react-three/drei";
import { useLoader } from "@react-three/fiber";
import type { Group, Texture } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { registerStudioResources } from "./renderer-release";

type StudioGLTF = { scene: Group };

/**
 * GLTFLoader from three itself, so Draco, KTX2 and Meshopt stay out of the studio chunk. Cached models outlive a
 * visit, so they are registered for release with the Studio renderer (see renderer-release.ts).
 */
export function useStudioModel(url: string) {
  const gltf = useLoader(GLTFLoader, url) as StudioGLTF;
  registerStudioResources(gltf.scene);
  return gltf;
}

useStudioModel.preload = (url: string) => {
  useLoader.preload(GLTFLoader, url);
};

useStudioModel.clear = (url: string) => {
  useLoader.clear(GLTFLoader, url);
};

/** drei's cached texture loader; the cached textures are registered for release like models. */
export function useStudioTexture<Url extends string | string[]>(input: Url) {
  const textures = useTexture(input);
  registerStudioResources((Array.isArray(textures) ? textures : [textures]) as Texture[]);
  return textures;
}
