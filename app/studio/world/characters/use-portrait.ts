import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { STUDIO_ASSET_REV } from "../../studio-assets";
import { useSceneClock } from "../SceneClock";
import { portraitRange } from "./portrait";
import type { RocketboxRig } from "./rocketbox-rig";

export function usePortrait(rig: RocketboxRig, role: "designer" | "developer" | "walker" | "receptionist") {
  const range = useRef<ReturnType<typeof portraitRange> | null>(null);
  const { quality } = useSceneClock();
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    const model = portraitRange(rig.root, `/studio/${STUDIO_ASSET_REV}/models/portrait-${role}.glb`, invalidate);
    range.current = model;
    return () => { range.current = null; model.dispose(); };
  }, [rig, role, invalidate]);
  useFrame(({camera}) => range.current?.update(camera,quality.tier !== "low"));
}
