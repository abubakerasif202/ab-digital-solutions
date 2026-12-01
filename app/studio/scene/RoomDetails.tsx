import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { brass } from "./Architecture";
import { createShadowGeometry, createShadowMaterial } from "../world/contact-shadow";

export type BoxDetail = readonly [
  color: string,
  center: readonly [number, number, number],
  size: readonly [number, number, number],
  rotationZ?: number,
];

const noRaycast = () => {};
const gold = "#c9a45c";
const light = "#edd9b0";
const ink = "#101418";
const ruby = "#a31630";

/** Batch small decorative pieces by object, not by piece. Existing room hit targets stay separate. */
export function DetailBoxes({ pieces, metalness = .35, roughness = .55, luminous = false }: { pieces: readonly BoxDetail[]; metalness?: number; roughness?: number; luminous?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    pieces.forEach(([color, center, size, rotationZ = 0], index) => {
      dummy.position.set(...center);
      dummy.scale.set(...size);
      dummy.rotation.z = rotationZ;
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, tint.set(color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [pieces]);
  return <instancedMesh ref={ref} args={[undefined, undefined, pieces.length]} raycast={noRaycast}>
    <boxGeometry />
    {luminous ? <meshBasicMaterial toneMapped={false} /> : <meshStandardMaterial metalness={metalness} roughness={roughness} />}
  </instancedMesh>;
}

type FixtureShadow = readonly [x: number, z: number, radiusX: number, radiusZ: number];

export function FixtureShadows({ fixtures, height }: { fixtures: readonly FixtureShadow[]; height: number }) {
  const shadows = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => createShadowGeometry(16), []);
  const material = useMemo(() => createShadowMaterial(), []);
  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);
  useLayoutEffect(() => {
    const mesh = shadows.current;
    if (!mesh) return;
    const model = new THREE.Object3D();
    fixtures.forEach(([x, z, radiusX, radiusZ], index) => {
      model.position.set(x, height, z);
      model.scale.set(radiusX, 1, radiusZ);
      model.updateMatrix();
      mesh.setMatrixAt(index, model.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [fixtures, height]);
  return <instancedMesh ref={shadows} args={[geometry, material, fixtures.length]} raycast={noRaycast} />;
}

const counter: readonly BoxDetail[] = [
  [ink, [-5,.11,4.48], [5.54,.14,.16]],
  [gold, [-5,.835,4.572], [5.46,.018,.021]],
  [gold, [-5,.315,4.572], [5.46,.018,.021]],
  [gold, [-7.48,.575,4.572], [.018,.52,.021]],
  [gold, [-2.52,.575,4.572], [.018,.52,.021]],
  [ink, [-6.7,1.013,4.27], [.56,.025,.39]],
  [ink, [-3.18,1.032,4.25], [.48,.046,.3]],
  [light, [-3.18,1.062,4.25], [.39,.018,.235]],
  [gold, [-3.005,1.077,4.25], [.018,.016,.199]],
  [ruby, [-3.21,1.074,4.23], [.15,.014,.14]],
  ...Array.from({ length: 11 }, (_, index): BoxDetail => [
    index % 3 === 0 ? "#906844" : "#624532", [-7.32 + index * .118, .574, 4.57], [.032,.46,.022],
  ]),
  ...Array.from({ length: 11 }, (_, index): BoxDetail => [
    index % 3 === 0 ? "#906844" : "#624532", [-3.87 + index * .118, .574, 4.57], [.032,.46,.022],
  ]),
];

export function ReceptionDetail() {
  return <>
    <DetailBoxes pieces={counter} />
    <group position={[-7.14,1.02,4.26]}>
      <mesh position={[0,.164,0]} raycast={noRaycast}>
        <cylinderGeometry args={[.12,.092,.328,12]} />
        <meshStandardMaterial color="#c7aa81" metalness={.28} roughness={.32} />
      </mesh>
      <mesh position={[0,.354,0]} raycast={noRaycast}>
        <cylinderGeometry args={[.068,.091,.12,10]} />
        <meshStandardMaterial color="#c7aa81" metalness={.28} roughness={.32} />
      </mesh>
      {[-.12, 0, .09].map((x, index) => <mesh key={x} position={[x,.47 + index * .06,0]} rotation={[.27,0,x * 4]} raycast={noRaycast}>
        <icosahedronGeometry args={[.127,1]} />
        <meshStandardMaterial color={["#637867", "#344d41", "#748a74"][index]} roughness={.91} />
      </mesh>)}
    </group>
    <mesh position={[-5,2.45,2.635]} raycast={noRaycast}>
      <torusGeometry args={[1.97,.019,6,32,Math.PI]} />
      <meshBasicMaterial color="#ffdfa9" />
    </mesh>
  </>;
}

// The four physical exhibits match the canonical featured service order: web, commerce, SEO, systems.
const exhibits: readonly (readonly BoxDetail[])[] = [
  [
    [gold, [-.19,1.54,-.14], [.86,.68,.10]], [ink, [-.19,1.54,-.08], [.76,.58,.04]],
    [ruby, [-.19,1.71,-.051], [.69,.18,.012]], [light, [-.27,1.55,-.05], [.47,.024,.012]],
    [light, [-.28,1.46,-.05], [.45,.024,.012]], [gold, [-.19,1.15,-.14], [.11,.23,.12]],
    [gold, [.39,1.35,.23], [.31,.61,.10]], [ink, [.39,1.36,.285], [.25,.51,.02]],
    [ruby, [.39,1.48,.302], [.2,.16,.012]], [light, [.39,1.31,.302], [.16,.024,.012]],
  ],
  [
    [ink, [-.31,1.4,-.16], [.55,.69,.12]], [gold, [-.31,1.65,-.085], [.46,.11,.04]],
    [ruby, [-.31,1.43,-.085], [.38,.16,.04]], [light, [-.31,1.25,-.085], [.32,.05,.04]],
    [light, [.33,1.33,.09], [.56,.55,.49]], [gold, [.33,1.615,.09], [.11,.025,.50]],
    [gold, [.33,1.33,.341], [.11,.55,.02]], [ink, [.48,1.32,.355], [.15,.11,.012]],
  ],
  [
    [ink, [0,1.135,0], [1.18,.16,.49]],
    ...([.24,.37,.49,.67] as const).map((height, index) => [index === 3 ? ruby : gold,
      [-.42 + index * .28, 1.21 + height/2, .03], [.16,height,.12]] satisfies BoxDetail),
    [light, [.31,1.93,.03], [.18,.035,.15]],
  ],
  [
    [ink, [0,1.14,0], [1.18,.17,.48]],
    [ruby, [0,1.63,.03], [.28,.27,.22]], [gold, [-.41,1.79,.03], [.22,.18,.19]],
    [gold, [.41,1.79,.03], [.22,.18,.19]], [light, [0,1.31,.03], [.17,.16,.17]],
    [gold, [-.22,1.71,.03], [.34,.034,.045], -.35], [gold, [.22,1.71,.03], [.34,.034,.045], .35],
    [gold, [0,1.45,.03], [.033,.21,.045]],
  ],
];

export function ServiceExhibit({ index, onOpen }: { index: number; onOpen: () => void }) {
  const pieces = exhibits[index];
  if (!pieces) return null;
  return <group>
    <DetailBoxes pieces={pieces} metalness={.32} roughness={.43} />
    <mesh position={[0,1.5,0]} userData={{ studioOcclusion: false }} onClick={(event) => { event.stopPropagation(); onOpen(); }}>
      <boxGeometry args={[1.26,.93,.82]} />
      {/* This material keeps the interaction volume out of the rendered scene. */}
      <meshBasicMaterial visible={false} />
    </mesh>
  </group>;
}

const table: readonly BoxDetail[] = [
  [ink, [-.49,.031,.16], [.63,.062,.42]],
  [light, [-.49,.069,.16], [.53,.018,.34]],
  [ruby, [-.49,.084,.16], [.55,.014,.36]],
  [gold, [-.63,.107,.16], [.022,.022,.27]],
  ["#c7b79e", [.4,.022,.48], [.356,.041,.245]],
  [ink, [.46,.049,.511], [.19,.014,.013], -.28],
  [gold, [.3,.043,.584], [.294,.009,.01]],
  [ink, [-.18,.012,-.47], [.408,.024,.274]],
  [light, [-.18,.029,-.47], [.341,.01,.204]],
  [ruby, [-.18,.036,-.4], [.34,.008,.047]],
];

export function ConsultationDetail() {
  return <group position={[5.6,1.2,4.3]}>
    <DetailBoxes pieces={table} />
    <mesh position={[0,-.12,0]} raycast={noRaycast}>
      <cylinderGeometry args={[1.72,1.72,.04,32]} />
      <meshStandardMaterial {...brass} roughness={.35} />
    </mesh>
    {[.55,.97].map((x) => <mesh key={x} position={[x,.074,-.22]} raycast={noRaycast}>
      <cylinderGeometry args={[.075,.056,.145,12]} />
      <meshStandardMaterial color="#d4bc99" roughness={.21} />
    </mesh>)}
  </group>;
}

const galleryBackdrop: BoxDetail[] = [
  ["#14191d", [-5,1.75,-8.18], [10.04,3.48,.15]],
  [gold, [-5,3.53,-8.088], [10.1,.04,.041]],
  [gold, [-5,.28,-8.076], [10.1,.034,.037]],
  ...[-9.9,-6.62,-3.38,-.12].map((x): BoxDetail => [gold, [x,1.87,-8.067], [.037,3.2,.038]]),
  ...[-8.6,-5,-1.4].map((x): BoxDetail => ["#292228", [x,1.87,-8.084], [2.87,2.94,.066]]),
];

const galleryAccentLights: BoxDetail[] = [
  ...[-9.93,-6.64,-3.36,-.09].map((x): BoxDetail => ["#dcab70", [x,1.84,-8.04], [.014,2.76,.014]]),
  ["#f1cd94", [-5,3.45,-8.041], [9.86,.027,.019]],
];

export function GalleryBackdrop() {
  return <>
    <DetailBoxes pieces={galleryBackdrop} metalness={.32} roughness={.5} />
    <DetailBoxes pieces={galleryAccentLights} luminous />
  </>;
}

const atelierBackdrop: BoxDetail[] = [
  ["#3c1c25", [5.5,1.79,-8.18], [9.73,3.2,.13]],
  ["#1c1b20", [5.5,.24,-8.09], [9.77,.45,.14]],
  [gold, [5.5,.484,-8.01], [9.82,.022,.018]],
  ...[2.2,4.4,6.6,8.8].flatMap((x): BoxDetail[] => [
    ["#191a20", [x,1.88,-8.075], [1.96,2.55,.101]],
    ["#492733", [x,1.9,-8.005], [1.72,2.33,.039]],
    ["#1e2325", [x,2.323,-7.974], [1.46,.655,.032]],
  ]),
  ...Array.from({ length: 38 }, (_, index): BoxDetail => [
    index % 5 === 0 ? "#9c6c47" : "#59313a", [1.03 + index * .239,1.017,-7.976], [.032,.395,.019],
  ]),
];

const atelierAccentLights: BoxDetail[] = [
  ...[2.2,4.4,6.6,8.8].map((x): BoxDetail => ["#ddad6b", [x,3.00,-7.973], [1.55,.027,.021]]),
  ["#e35a73", [5.5,3.409,-8.09], [9.64,.033,.014]],
];

export function AtelierBackdrop() {
  return <>
    <DetailBoxes pieces={atelierBackdrop} metalness={.24} roughness={.65} />
    <DetailBoxes pieces={atelierAccentLights} luminous />
  </>;
}

export function GalleryStatusLight({ active, animate }: { active: boolean; animate: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const started = useRef<number | null>(null);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    if (!ref.current) return;
    started.current = active && animate ? performance.now() : null;
    ref.current.scale.x = started.current === null ? 1 : .15;
    invalidate();
  }, [active, animate, invalidate]);
  useFrame(() => {
    if (started.current === null || !ref.current) return;
    const progress = Math.min((performance.now() - started.current) / 320, 1);
    ref.current.scale.x = .15 + .85 * (1 - (1 - progress) ** 3);
    if (progress < 1) invalidate();
    else started.current = null;
  });
  return <group ref={ref} position={[0,-1.22,.128]}>
    <mesh raycast={noRaycast}>
      <boxGeometry args={[active ? 1.28 : .35,.024,.015]} />
      <meshBasicMaterial color={active ? "#c8173a" : "#5e4f3b"} />
    </mesh>
    {active && <mesh position={[0,.022,0]} raycast={noRaycast}>
      <boxGeometry args={[.72,.01,.015]} />
      <meshBasicMaterial color="#f5d99b" />
    </mesh>}
  </group>;
}
