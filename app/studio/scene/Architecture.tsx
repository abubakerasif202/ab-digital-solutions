import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BrassMaterial, GraniteFloorMaterial, MarbleMaterial, WalnutMaterial, useBlockResources } from "./Materials";
import { useSceneClock } from "../world/SceneClock";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as THREE from "three";

export const brass = { color: "#c9a45c", metalness: 0.88, roughness: 0.2 };
export const charcoal = { color: "#14171b", metalness: 0.22, roughness: 0.48 };

export function Block({ position, size, color = "#14171b", metalness = 0.18, roughness = 0.48 }: { position: [number, number, number]; size: [number, number, number]; color?: string; metalness?: number; roughness?: number }) {
  const { geometry, material } = useBlockResources(color, metalness, roughness);
  // The provider owns these resources; unmounting one block must not dispose its neighbours.
  return <mesh position={position} scale={size} geometry={geometry} material={material} dispose={null} />;
}

export function MarbleBlock({ position, size }: { position: [number, number, number]; size: [number, number, number] }) {
  return <mesh position={position}><boxGeometry args={size} /><MarbleMaterial /></mesh>;
}

/** Soft radial architectural sheen pools on the honed granite floor — gives rich light bounce at <0.15ms GPU. */
function FloorReflectionPools() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, "rgba(255,255,255,0.42)");
    grad.addColorStop(0.45, "rgba(255,255,255,0.16)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);

  const pools: Array<{ pos: [number, number, number]; size: [number, number]; color: string; opacity: number }> = [
    // Reception warm gilt arch reflection & subtle ruby monogram sheen
    { pos: [-5, 0.044, 5.2], size: [6.4, 4.4], color: "#f2ca82", opacity: 0.28 },
    { pos: [-5, 0.045, 2.5], size: [4.2, 3.2], color: "#c8173a", opacity: 0.2 },
    // Portfolio gallery display spill onto dark granite floor
    { pos: [-5, 0.044, -2.2], size: [9.2, 4.2], color: "#f6ddad", opacity: 0.22 },
    // Services atelier ruby architectural niche reflection
    { pos: [5.5, 0.044, -2.6], size: [8.4, 4.4], color: "#d4284c", opacity: 0.26 },
    // Consultation lounge overhead halo reflection
    { pos: [5.6, 0.044, 4.3], size: [6.6, 6.6], color: "#ffdca0", opacity: 0.24 },
  ];

  return (
    <group>
      {pools.map((pool, i) => (
        <mesh
          key={i}
          position={pool.pos}
          rotation={[-Math.PI / 2, 0, 0]}
          userData={{ studioOcclusion: false }}
          renderOrder={1}
        >
          <planeGeometry args={pool.size} />
          <meshBasicMaterial
            map={texture}
            color={pool.color}
            transparent
            opacity={pool.opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

export function Architecture() {
  return <group>
    <Block position={[0,-.4,0]} size={[23,.8,18]} color="#0a0c0f" metalness={.45} roughness={.28} />
    {/* Honed dark architectural granite slab (Poly Haven CC0 PBR) eliminates uniform mirror hotspots. */}
    <mesh position={[0,.02,0]}>
      <boxGeometry args={[22.5,.04,17.5]} />
      <GraniteFloorMaterial />
    </mesh>
    <FloorReflectionPools />
    <CofferedCeiling />
    {/* Fine brushed-brass reveals articulate the floor grid. */}
    {[-7.5,-3.75,0,3.75,7.5].map((x) => <Block key={x} position={[x,.05,0]} size={[.016,.008,17.3]} color="#c9a45c" metalness={.88} roughness={.24} />)}
    {[-5.75,-2.9,0,2.9,5.75].map((z) => <Block key={z} position={[0,.05,z]} size={[22.3,.008,.016]} color="#c9a45c" metalness={.88} roughness={.24} />)}
    {/* Rear architectural spine wall & west smoked-walnut acoustic wall. */}
    <Block position={[0,2,-8.6]} size={[22.5,4,.3]} color="#131014" roughness={.55} />
    <mesh position={[-11.1,1.8,0]}>
      <boxGeometry args={[.3,3.6,17.5]} />
      <WalnutMaterial color="#8b7765" />
    </mesh>
    <Block position={[0,4.1,-8.6]} size={[22.7,.12,.38]} color="#c9a45c" metalness={.88} roughness={.22} />
    <Block position={[-11.1,3.68,0]} size={[.38,.12,17.5]} color="#c9a45c" metalness={.88} roughness={.22} />
    <Block position={[-10.92,.14,0]} size={[.05,.24,17.4]} color="#c9a45c" metalness={.86} roughness={.26} />
    {/* Vertical brass fluting and architectural walnut rib fins. */}
    <WallFlutes />
    <WestWallRibs />
    {/* Sculpted structural brass columns with plinth bases and illuminated capitals. */}
    {[-10.5,0,10.5].flatMap((x) => [-7.8,7.8].map((z) => <group key={`${x}-${z}`} position={[x,0,z]}>
      <Block position={[0,.16,0]} size={[.42,.28,.42]} color="#181519" metalness={.35} roughness={.36} />
      <Block position={[0,.32,0]} size={[.34,.04,.34]} color="#c9a45c" metalness={.88} roughness={.22} />
      <Block position={[0,2.3,0]} size={[.24,4.6,.24]} color="#c9a45c" metalness={.85} roughness={.24} />
      <Block position={[0,4.64,0]} size={[.55,.12,.55]} color="#c9a45c" metalness={.78} roughness={.26} />
    </group>))}
    {/* Perimeter gilt ceiling beams & coffered architectural ribs with linear warm cove lighting. */}
    <Block position={[0,4.6,-7.8]} size={[21.3,.18,.18]} color="#c9a45c" metalness={.84} roughness={.24} />
    <Block position={[0,4.6,7.8]} size={[21.3,.18,.18]} color="#c9a45c" metalness={.84} roughness={.24} />
    {[-10.5,-5.25,0,5.25,10.5].map((x) => <group key={x}>
      <Block position={[x,4.6,0]} size={[.16,.18,15.6]} color="#a7894d" metalness={.76} />
      <mesh position={[x,4.48,0]} userData={{ studioOcclusion: false }}>
        <boxGeometry args={[.035,.018,14.2]} />
        <meshBasicMaterial color={x === 5.25 ? "#f6c9a2" : "#ffe0a4"} />
      </mesh>
    </group>)}
    {/* Inset Nero Marquina marble wall panel and vivid ruby acoustic gallery niche. */}
    <MarbleBlock position={[-5,2.1,-8.37]} size={[9.7,3.5,.06]} />
    <Block position={[5.4,2.1,-8.32]} size={[9.2,3.5,.12]} color="#4a1120" roughness={.78} />
    <mesh position={[-5,3.94,-8.21]} userData={{ studioOcclusion: false }}><boxGeometry args={[9.7,.025,.03]} /><meshBasicMaterial color="#ffe1a3" /></mesh>
    <mesh position={[5.4,3.94,-8.21]} userData={{ studioOcclusion: false }}><boxGeometry args={[9.2,.025,.03]} /><meshBasicMaterial color="#e02446" /></mesh>
    {/* Glass screens with brushed-brass mullions & transom dividing the atelier and meeting space. */}
    {[2.5,5,7.5].map((x) => <group key={x} position={[x,1.6,.3]}>
      <mesh><boxGeometry args={[2.35,3.1,.045]} /><meshPhysicalMaterial color="#8fb5c2" transparent opacity={.14} roughness={.1} metalness={.14} depthWrite={false} /></mesh>
      <Block position={[-1.2,0,0]} size={[.04,3.2,.08]} color="#c9a45c" metalness={.86} />
      <Block position={[0,1.58,0]} size={[2.42,.045,.08]} color="#c9a45c" metalness={.86} />
      <Block position={[0,-1.56,0]} size={[2.42,.07,.09]} color="#201c1f" metalness={.45} />
    </group>)}
  </group>;
}

function WallFlutes() {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < 38; i++) {
      matrix.makeTranslation(-10.5 + i * .56, 2, -8.39);
      ref.current!.setMatrixAt(i, matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[undefined, undefined, 38]}><boxGeometry args={[.025,3.9,.035]} /><BrassMaterial /></instancedMesh>;
}

function WestWallRibs() {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < 24; i++) {
      matrix.makeTranslation(-10.92, 1.95, -7.8 + i * .68);
      ref.current!.setMatrixAt(i, matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[undefined, undefined, 24]}><boxGeometry args={[.035,3.42,.045]} /><BrassMaterial color="#a6874e" /></instancedMesh>;
}

/** Four bays between the existing structural beams. Downward faces leave
 * the cutaway visible from above, including in the floor map. */
function CofferedCeiling() {
  const { quality } = useSceneClock();
  const detailed = quality.tier !== "low";
  const [timber, baffles, opal] = useMemo(() => {
    const boards: THREE.BufferGeometry[] = [];
    const fittings: THREE.BufferGeometry[] = [];
    const lenses: THREE.BufferGeometry[] = [];
    const count = detailed ? 17 : 8;
    const pitch = 5.02 / count;
    for (const x of [-7.875, -2.625, 2.625, 7.875]) {
      for (let i = 0; i < count; i++) {
        const centre = x - 2.51 + pitch * (i + .5);
        const face = new THREE.PlaneGeometry(pitch - .016, 15.35).rotateX(Math.PI / 2);
        face.translate(centre, 4.47 + (i % 3) * .011, 0);
        boards.push(face);
        if (detailed) {
          boards.push(new THREE.PlaneGeometry(.046, 15.35)
            .rotateX(Math.PI / 2).rotateZ(Math.PI / 2)
            .translate(centre + pitch / 2 - .008, 4.49, 0));
        }
      }
      for (const z of [-6.55, -3.35, -.15, 6.55]) {
        fittings.push(new THREE.CylinderGeometry(.137, .137, .115, 16, 1, true).translate(x, 4.42, z));
        fittings.push(new THREE.RingGeometry(.086, .138, 16).rotateX(Math.PI / 2).translate(x, 4.363, z));
        lenses.push(new THREE.CircleGeometry(.086, 16).rotateX(Math.PI / 2).translate(x, 4.369, z));
      }
    }
    return [boards, fittings, lenses].map(parts => {
      const geometry = mergeGeometries(parts);
      parts.forEach(part => part.dispose());
      return geometry;
    });
  }, [detailed]);
  return <group userData={{ studioOcclusion: false }}>
    <mesh geometry={timber} raycast={() => {}}><WalnutMaterial color="#836554" /></mesh>
    <mesh geometry={baffles} raycast={() => {}}><BrassMaterial color="#897452" /></mesh>
    <mesh geometry={opal} raycast={() => {}}>
      <meshStandardMaterial color="#fff1d6" emissive="#ffdc9f" emissiveIntensity={1.8} roughness={.36} />
    </mesh>
  </group>;
}
