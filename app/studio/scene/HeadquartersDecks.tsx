import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { layout } from "../world/world-layout";
import { CanvasTexture, SRGBColorSpace, type Group } from "three";
import { departments, type Department } from "../departments";
import { Block } from "./Architecture";
import { Hotspot } from "./Spaces";
import type { Area } from "../studio-state";
import { DepartmentFurnishings } from "./DepartmentFurnishings";
import { DetailBoxes, FixtureShadows, type BoxDetail } from "./RoomDetails";

const ink = "#121219", gilt = "#d4af65";
const boards = {
  development: ["01  RESPONSIVE LAYOUT", "02  APPLICATION LOGIC", "03  DATA VALIDATION"],
  automation: ["01  ENQUIRY", "02  HUMAN REVIEW", "03  FOLLOW-UP"],
  marketing: ["01  CRAWLABILITY", "02  PAGE RELEVANCE", "03  SEARCH VISIBILITY"],
  creative: ["OBSIDIAN", "RUBY", "CHAMPAGNE", "IVORY"],
} as const;

function ExhibitScreen({ id, onOpen }: { id: Exclude<Department, "rooftop">; onOpen?: () => void }) {
  const room = departments[id];
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768; canvas.height = 384;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "#101017"; context.fillRect(0, 0, 768, 384);
    context.fillStyle = room.accent; context.fillRect(28, 29, 712, 2);
    context.font = "600 34px sans-serif"; context.fillText(room.title, 34, 82);
    context.fillStyle = "#f5efe4"; context.font = "16px monospace"; context.fillText(room.motif, 34, 119);
    const swatches = ["#29272d", "#b51238", "#f2d69c", "#f5efe4"];
    boards[id].forEach((label, index) => {
      const width = 690 / boards[id].length;
      const x = 34 + index * width;
      context.fillStyle = id === "creative" ? swatches[index] : "#22232b";
      context.fillRect(x, 155, width - 9, 111);
      context.fillStyle = id === "creative" && index > 1 ? "#151518" : "#f5efe4";
      context.font = "600 13px monospace"; context.fillText(label, x + 10, 188);
      if (id !== "creative") {
        context.fillStyle = room.accent;
        for (let i = 0; i < 5; i++) context.fillRect(x + 10 + i * 23, 246 - (i + 1) * (4 + index), 14, (i + 1) * (4 + index));
      }
    });
    context.fillStyle = "#c6b7ab"; context.font = "15px monospace";
    context.fillText("AB WEB STUDIO     /     ILLUSTRATIVE EXHIBIT", 34, 333);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
  }, [id, room]);
  useEffect(() => () => texture?.dispose(), [texture]);
  return <mesh position={[0, 2.15, -1.927]} onClick={onOpen && ((event) => { event.stopPropagation(); onOpen(); })}>
    <planeGeometry args={[3.52, 1.76]} />
    <meshBasicMaterial map={texture ?? null} color={texture ? "#ffffff" : ink} toneMapped={false} />
  </mesh>;
}

function Exhibit({ id, interactive, onSelect }: { id: Exclude<Department, "rooftop">; interactive: boolean; onSelect: (area: Area) => void }) {
  const { x, z, accent, title } = departments[id];
  return <group position={[x, 0, z]}>
    <DepartmentFurnishings id={id} />
    <Block position={[0, 2.15, -1.983]} size={[3.64, 1.88, .106]} color={gilt} metalness={.72} roughness={.37} />
    <ExhibitScreen id={id} onOpen={interactive ? () => onSelect(id) : undefined} />
    <Block position={[0, .43, -1.67]} size={[2.41, .77, .6]} color={ink} metalness={.28} roughness={.55} />
    <Block position={[0, .84, -1.67]} size={[2.5, .05, .64]} color="#77604c" metalness={.35} roughness={.44} />
    <mesh position={[0, .73, -1.365]}><boxGeometry args={[2.18, .025, .014]} /><meshBasicMaterial color={accent} /></mesh>
    <Hotspot area={id} label={title} position={[0, .66, -.5]} onSelect={onSelect} />
  </group>;
}

const sofaPiping: BoxDetail[] = [
  ["#bc895d", [0, .48, .475], [4.08, .02, .02]],
  ["#bc895d", [0, .94, -.301], [3.73, .021, .018]],
  ...[-1.98, 1.98].map((side): BoxDetail => ["#6c4138", [side, .58, 0], [.19, .28, .9]]),
];

const terraceLeafClusters = [
  { offset: [-.25,.13,.015], scale: [.19,.26,.155], color: "#577d67" },
  { offset: [-.112,.28,.052], scale: [.16,.37,.16], color: "#396756" },
  { offset: [.008,.405,-.016], scale: [.173,.29,.14], color: "#798f75" },
  { offset: [.115,.266,.031], scale: [.18,.29,.14], color: "#446e5a" },
  { offset: [.254,.149,-.008], scale: [.19,.247,.16], color: "#648974" },
] as const;

function TerracePlanter({ x }: { x: number }) {
  return <group position={[x, 0, -.728]}>
    <Block position={[0, .24, 0]} size={[.885,.48,.545]} color="#484447" metalness={.24} roughness={.68} />
    <Block position={[0, .48, 0]} size={[.925,.038,.572]} color="#a39580" metalness={.18} roughness={.59} />
    <group position={[0, .53, 0]}>
      {terraceLeafClusters.map(({ offset, scale, color }) => <mesh key={color} position={offset} scale={scale} rotation={[.15,0,offset[0] * -2.35]}>
        <icosahedronGeometry args={[1,1]} />
        <meshStandardMaterial color={color} roughness={.85} />
      </mesh>)}
    </group>
  </group>;
}

function TerraceSeating({ x }: { x: number }) {
  return <group position={[x, 0, -4.6]}>
    <Block position={[0, .18, 0]} size={[4.12, .36, .97]} color="#24171d" metalness={.36} />
    <RoundedBox args={[4.19, .58, .24]} radius={.105} smoothness={2} position={[0, .67, -.44]}><meshStandardMaterial color="#66152d" roughness={.88} /></RoundedBox>
    {[-1.39, 0, 1.39].map((offset) => <RoundedBox key={offset} args={[1.35, .19, .91]} radius={.075} smoothness={2} position={[offset, .43, .03]}><meshStandardMaterial color="#543041" roughness={.84} /></RoundedBox>)}
    <DetailBoxes pieces={sofaPiping} metalness={.35} />
    {[-1.46, 1.46].map((offset) => <RoundedBox key={offset} position={[offset, .68, -.24]} rotation={[-.21, 0, offset * .08]} args={[.42, .43, .15]} radius={.06} smoothness={1}>
      <meshStandardMaterial color={offset > 0 ? "#bd8e64" : "#a14952"} roughness={.9} />
    </RoundedBox>)}
    <Block position={[0, .2, 1.47]} size={[1.56, .4, .74]} color="#27272b" metalness={.22} />
    <Block position={[0, .435, 1.47]} size={[2.04, .075, 1.02]} color="#a69384" metalness={.12} roughness={.64} />
    <mesh position={[.45, .579, 1.44]}><cylinderGeometry args={[.135, .09, .225, 10]} /><meshStandardMaterial color="#ece0ca" roughness={.48} /></mesh>
    <mesh position={[.45, .734, 1.44]}><dodecahedronGeometry args={[.16]} /><meshStandardMaterial color="#477563" roughness={.82} /></mesh>
    <TerracePlanter x={x < 0 ? -1.62 : 1.62} />
  </group>;
}

const roofConsole: BoxDetail[] = [
  ["#3c1c27", [0, .47, -.055], [4.42, .94, .97]],
  ["#af8d69", [0, .98, -.055], [4.55, .095, 1.045]],
  ["#bd9966", [0, .161, .438], [4.3, .027, .016]],
  ...Array.from({ length: 25 }, (_, index): BoxDetail => [
    index % 4 === 0 ? "#966f4c" : "#614237", [(index - 12) * .17, .556, .437], [.083, .66, .032],
  ]),
];

const terracePaving: BoxDetail[] = [
  ["#625852", [0, .011, -4.46], [17.65,.022,4.02]],
  // The ribs are separate stone pieces in the same draw as the mortar bed.
  ...Array.from({ length: 28 }, (_, index): BoxDetail => [
    index % 5 === 0 ? "#61534c" : "#544942", [(index - 13.5) * .625,.02,-4.46], [.602,.009,3.963],
  ]),
];

const terraceShadows = [
  [-6.8, -4.6, 2.41, .83], [6.8, -4.6, 2.41, .83],
  [-6.8, -3.13, 1.31, .72], [6.8, -3.13, 1.31, .72],
  [0, -4.65, 2.51, .78],
] as const;

function Deck({ floor }: { floor: number }) {
  return <>
    {/* The open roof slab is matte so the harbour key lights do not form a mirror hotspot near the camera. */}
    <Block position={[0, -.18, 0]} size={[22, .36, 17.2]} color="#19171d" metalness={floor > 10 ? .3 : .6} roughness={floor > 10 ? .62 : .22} />
    {[-8.45, 8.45].map((z) => <group key={z}>
      <Block position={[0, .94, z]} size={[22, .1, .12]} color={gilt} metalness={.8} />
      <mesh position={[0, .44, z]}><boxGeometry args={[21.9, .91, .03]} /><meshPhysicalMaterial color="#a0bec7" transparent opacity={.2} depthWrite={false} roughness={.1} /></mesh>
    </group>)}
    {[-10.9, 10.9].map((x) => <Block key={x} position={[x, .62, 0]} size={[.1, 1.24, 17.2]} color="#30252b" metalness={.52} />)}
    {[-7.2, 0, 7.2].map((x) => <Block key={x} position={[x, .009, 0]} size={[.028, .018, 16.6]} color={gilt} metalness={.84} />)}
    <pointLight position={[0, 4.4, 2]} intensity={floor > 10 ? 22 : 48} distance={19} color="#ffe1ac" />
  </>;
}

function LiftCabin() {
  const cabin = useRef<Group>(null);
  const { x, z } = layout.lift;
  useFrame(({ camera }) => {
    if (!cabin.current) return;
    const position = camera.position;
    const betweenFloors = (position.y > 3.15 && position.y < 7.2) || (position.y > 8.9 && position.y < 13);
    cabin.current.visible = betweenFloors && Math.abs(position.x - x) < .42 && Math.abs(position.z - z) < .42;
    cabin.current.position.y = position.y - 1.65;
  });
  return <group ref={cabin} visible={false} position={[x, 0, z]}>
    <Block position={[0, -.08, 0]} size={[2.1, .16, 2.55]} color="#1b1a20" metalness={.7} />
    {[-1, 1].map((side) => <group key={side} position={[side * 1.03, 0, 0]}>
      <Block position={[0, 1.28, -1.2]} size={[.055, 2.6, .055]} color={gilt} metalness={.84} />
      <Block position={[0, 1.15, 0]} size={[.065, .07, 2.43]} color={gilt} metalness={.84} />
      <mesh position={[0, .57, 0]}><boxGeometry args={[.026, 1.12, 2.42]} /><meshPhysicalMaterial color="#a0bec7" transparent opacity={.19} depthWrite={false} /></mesh>
    </group>)}
  </group>;
}

export function HeadquartersDecks({ area, onSelect }: { area: Area; onSelect: (area: Area) => void }) {
  const upper = useRef<Group>(null), roof = useRef<Group>(null);
  useFrame(({ camera }) => {
    if (upper.current) upper.current.visible = camera.position.y >= 5.65 && camera.position.y < 12.4;
    if (roof.current) roof.current.visible = camera.position.y >= 10.9 && (camera.position.y < 20 || area === "rooftop");
  });
  return <>
    <LiftCabin />
    <group ref={upper} position={[0, 6, 0]} visible={false}>
      <Deck floor={6} />
      {(Object.keys(boards) as (keyof typeof boards)[]).map((id) => <Exhibit key={id} id={id} interactive={area in boards} onSelect={onSelect} />)}
    </group>
    <group ref={roof} position={[0, 11.5, 0]} visible={false}>
      <Deck floor={11.5} />
      <DetailBoxes pieces={terracePaving} metalness={.08} roughness={.84} />
      <FixtureShadows fixtures={terraceShadows} height={.027} />
      {[-6.8, 6.8].map((x) => <TerraceSeating key={x} x={x} />)}
      <group position={[0, 0, -4.6]}><DetailBoxes pieces={roofConsole} metalness={.19} roughness={.57} /></group>
      <Hotspot area="rooftop" label="Start a project from the rooftop" position={[0, 1.25, -2.5]} onSelect={onSelect} />
    </group>
  </>;
}
