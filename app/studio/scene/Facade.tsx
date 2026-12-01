import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type Group } from "three";
import { monogramUrl } from "../studio-assets";
import { Block } from "./Architecture";
import { useStudioModel } from "./load-model";
import { layout } from "../world/world-layout";
import { worldState } from "../world/worldState";

const glass = { color: "#8fb3be", transparent: true, opacity: .13, roughness: .08, metalness: .12, depthWrite: false } as const;

// Front elevation of the studio: brass-framed glazing, an automatic entrance, canopy and the gold monogram.
export function Facade({ reduced = false, exterior = false, walking = false }: { reduced?: boolean; exterior?: boolean; walking?: boolean }) {
  const { scene } = useStudioModel(monogramUrl);
  const sign = useMemo(() => scene.clone(true), [scene]);
  const z = layout.facadeZ;
  const doorL = layout.door.x - layout.door.width / 2, doorR = layout.door.x + layout.door.width / 2;
  const glazing: [number, number][] = [[-11.1, doorL], [doorR, 11.1]];
  return <group>
    {glazing.map(([a, b]) => {
      const width = b - a;
      const bays = Math.max(1, Math.round(width / 2.6));
      return <group key={a} position={[(a + b) / 2, 0, z]}>
        <mesh position={[0, 2.1, 0]}><boxGeometry args={[width, 4.2, .04]} /><meshPhysicalMaterial {...glass} /></mesh>
        {Array.from({ length: bays + 1 }, (_, i) => <Block key={i} position={[-width / 2 + i * width / bays, 2.1, 0]} size={[.07, 4.2, .1]} color="#c9a45c" metalness={.85} />)}
        <Block position={[0, .08, 0]} size={[width, .16, .14]} color="#c9a45c" metalness={.85} />
      </group>;
    })}
    <UpperElevation exterior={exterior} />
    <SlidingDoors reduced={reduced} walking={walking} />
    {/* Door frame, transom glass and fascia carrying the monogram. */}
    {[doorL, doorR].map((x) => <Block key={x} position={[x, layout.door.height / 2, z]} size={[.12, layout.door.height, .16]} color="#c9a45c" metalness={.88} />)}
    <Block position={[layout.door.x, layout.door.height + .05, z]} size={[layout.door.width + .24, .1, .16]} color="#c9a45c" metalness={.88} />
    <mesh position={[layout.door.x, (layout.door.height + 4.2) / 2 + .05, z]}><boxGeometry args={[layout.door.width, 4.2 - layout.door.height - .05, .04]} /><meshPhysicalMaterial {...glass} /></mesh>
    <Block position={[0, 4.35, z]} size={[22.4, .5, .3]} color="#101216" metalness={.38} roughness={.36} />
    <Block position={[0, 4.62, z + .02]} size={[22.6, .06, .34]} color="#c9a45c" metalness={.88} />
    <Block position={[layout.door.x, 3.62, z + .22]} size={[3.1, 1.2, .08]} color="#0c0e11" roughness={.5} />
    <Block position={[layout.door.x, 3.62, z + .25]} size={[2.95, 1.06, .03]} color="#4a1120" roughness={.65} />
    <group position={[layout.door.x, 3.62, z + .45]} scale={.55}><primitive object={sign} /></group>
    <mesh position={[layout.door.x, 3.0, z + .5]}><boxGeometry args={[2.6, .03, .02]} /><meshBasicMaterial color="#ffe0a3" /></mesh>
    {/* Threshold slab; no canopy, so the monogram stays visible from the street. */}
    <Block position={[layout.door.x, .06, z + .3]} size={[layout.door.width + .6, .12, .6]} color="#1d2024" roughness={.32} />
    <mesh position={[layout.door.x, .125, z + .58]}><boxGeometry args={[layout.door.width + .2, .012, .02]} /><meshBasicMaterial color="#c8173a" /></mesh>
  </group>;
}

function UpperElevation({ exterior }: { exterior: boolean }) {
  const elevation = useRef<Group>(null);
  useFrame(({ camera }) => {
    if (elevation.current) elevation.current.visible = exterior && (camera.position.z > layout.facadeZ + .45 || Math.abs(camera.position.x) > 12);
  });
  return <group ref={elevation} position={[0, 0, layout.facadeZ]} visible={false}>
    {[5.85, 11.28].map((y) => <group key={y}>
      <Block position={[0, y, 0]} size={[22.65, .55, .56]} color="#202127" metalness={.58} roughness={.4} />
      <Block position={[0, y + .24, .3]} size={[22.68, .036, .085]} color="#c6a160" metalness={.88} />
    </group>)}
    <mesh position={[0, 8.56, -.015]}>
      <boxGeometry args={[22.1, 4.9, .075]} />
      <meshPhysicalMaterial {...glass} opacity={.73} color="#36525e" clearcoat={.65} />
    </mesh>
    {Array.from({ length: 11 }, (_, index) => {
      const x = (index - 5) * 2.22;
      return <group key={x} position={[x, 0, 0]}>
        <Block position={[0, 8.56, .1]} size={[.095, 5.08, .23]} color="#a7844b" metalness={.78} />
        {index < 10 && <>
          <Block position={[1.11, 6.35, -.4]} size={[2.1, .4, .15]} color="#15191f" metalness={.35} />
          <mesh position={[1.11, 10.76, -.38]}>
            <boxGeometry args={[1.9, .035, .065]} />
            <meshBasicMaterial color={index % 3 === 0 ? "#e85977" : "#f0c687"} />
          </mesh>
        </>}
      </group>;
    })}
    {[-1, 1].map((side) => <group key={side} position={[side * 11.16, 0, -8.73]}>
      <Block position={[0, 8.57, 0]} size={[.27, 4.86, 17.45]} color="#23262d" metalness={.48} roughness={.49} />
      {[6.18, 10.9].map((y) => <Block key={y} position={[side * .15, y, 0]} size={[.04, .045, 17.45]} color="#a7844b" metalness={.84} />)}
      {[2, 4.5, 7].map((z) => <Block key={z} position={[side * .15, 8.57, z]} size={[.06, 4.8, .12]} color="#a7844b" metalness={.76} />)}
    </group>)}
  </group>;
}

function SlidingDoors({ reduced, walking }: { reduced: boolean; walking: boolean }) {
  const left = useRef<Group>(null), right = useRef<Group>(null);
  const half = layout.door.width / 2;
  const height = layout.door.height;
  useFrame(({ camera, invalidate }, delta) => {
    if (!left.current || !right.current) return;
    const { x, y, z } = walking ? worldState.visitor : camera.position;
    const open = y < height && Math.abs(x - layout.door.x) < 2 && Math.abs(z - layout.facadeZ) < 3.15;
    const goal = half / 2 + (open ? half : 0);
    const distance = reduced ? goal : MathUtils.damp(right.current.position.x, goal, 9, Math.min(delta, .06));
    const settled = Math.abs(distance - goal) < .006;
    right.current.position.x = settled ? goal : distance;
    left.current.position.x = -right.current.position.x;
    if (!settled) invalidate();
  });
  return <group position={[layout.door.x, 0, layout.facadeZ + .09]}>
    {[-1, 1].map((side) => <group key={side} ref={side < 0 ? left : right} position={[side * half / 2, 0, 0]}>
      <mesh position={[0, height / 2, 0]}><boxGeometry args={[half - .04, height - .08, .04]} /><meshPhysicalMaterial {...glass} opacity={.25} /></mesh>
      {[-1, 1].map((edge) => <Block key={edge} position={[edge * (half / 2 - .025), height / 2, 0]} size={[.045, height - .05, .075]} color="#d4af65" metalness={.85} />)}
      <Block position={[0, .09, 0]} size={[half - .015, .12, .075]} color="#d4af65" metalness={.85} />
      <Block position={[-side * (half / 2 - .14), 1.17, .055]} size={[.045, .31, .07]} color="#f2d69c" metalness={.78} />
    </group>)}
  </group>;
}

// Everything the cutaway slab doesn't cover: forecourt and the land between studio and harbour.
export function Ground() {
  return <mesh position={[0, -.07, 4]} rotation={[-Math.PI / 2, 0, 0]} userData={{ studioOcclusion: false }}><planeGeometry args={[240, 88]} /><meshStandardMaterial color="#191b1f" roughness={.92} /></mesh>;
}
