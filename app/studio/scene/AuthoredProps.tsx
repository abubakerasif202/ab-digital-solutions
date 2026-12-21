"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useStudioModel } from "./load-model";
import { studioModelUrls } from "../studio-assets";

export type PropModelKey =
  | "reception"
  | "loungeChair"
  | "concierge"
  | "accentChair"
  | "terraceSofa"
  | "coffeeTable"
  | "indoorPlant"
  | "botanicalFeature"
  | "brassVase"
  | "pendantLamp";

/**
 * Renders a Blender and Poly Haven GLB model, sharing parsed geometry & textures across
 * repeated placements so GPU uploads occur once and disposal never corrupts sibling instances.
 */
export function AuthoredProp({
  model,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  occludes = false,
  visible = true,
}: {
  model: PropModelKey;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  occludes?: boolean;
  visible?: boolean;
}) {
  const { scene } = useStudioModel(studioModelUrls[model]);
  const instance = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        if (!occludes) node.userData.studioOcclusion = false;
      }
    });
    return clone;
  }, [scene, occludes]);

  const scaleVec: [number, number, number] = Array.isArray(scale) ? scale : [scale, scale, scale];
  return (
    <group position={position} rotation={rotation} scale={scaleVec} visible={visible}>
      {model === "botanicalFeature" && (
        <group>
          <mesh position={[0, 0.16, 0]} userData={{ studioOcclusion: false }}>
            <cylinderGeometry args={[0.24, 0.19, 0.32, 20]} />
            <meshStandardMaterial color="#1f1c20" roughness={0.38} metalness={0.28} />
          </mesh>
          <mesh position={[0, 0.325, 0]} userData={{ studioOcclusion: false }}>
            <cylinderGeometry args={[0.252, 0.245, 0.03, 20]} />
            <meshStandardMaterial color="#c9a45c" roughness={0.28} metalness={0.86} />
          </mesh>
        </group>
      )}
      <group position={model === "botanicalFeature" ? [0, 0.24, 0] : [0, 0, 0]}>
        <primitive object={instance} dispose={null} />
      </group>
    </group>
  );
}
