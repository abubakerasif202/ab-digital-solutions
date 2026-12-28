import { ExecutiveOffice } from "./ExecutiveOffice";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { layout } from "../world/world-layout";
import { CanvasTexture, SRGBColorSpace, type Group, type PointLight } from "three";
import { departments, type Department } from "../departments";
import { Block, MarbleBlock } from "./Architecture";
import { AuthoredProp } from "./AuthoredProps";
import { GraniteFloorMaterial, MarbleMaterial, TerraceStoneMaterial } from "./Materials";
import { Hotspot } from "./Spaces";
import type { Area } from "../studio-state";
import { DepartmentFurnishings } from "./DepartmentFurnishings";
import { DetailBoxes, FixtureShadows, type BoxDetail } from "./RoomDetails";
import { useSceneClock } from "../world/SceneClock";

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
    <Block position={[0, 2.15, -1.983]} size={[3.64, 1.88, .106]} color={gilt} metalness={.76} roughness={.32} />
    <ExhibitScreen id={id} onOpen={interactive ? () => onSelect(id) : undefined} />
    <Block position={[0, .43, -1.67]} size={[2.41, .77, .6]} color={ink} metalness={.28} roughness={.55} />
    <MarbleBlock position={[0, .84, -1.67]} size={[2.5, .055, .64]} />
    <mesh position={[0, .73, -1.365]} userData={{ studioOcclusion: false }}><boxGeometry args={[2.18, .025, .014]} /><meshBasicMaterial color={accent} /></mesh>
    <Hotspot area={id} label={title} position={[0, .66, -.5]} onSelect={onSelect} />
  </group>;
}

function TerraceSeating({ x, rich }: { x: number; rich: boolean }) {
  return <group position={[x, 0, -4.6]}>
    {/* Authentic Poly Haven CC0 luxury ruby-upholstered terrace sofa + modern coffee table */}
    <AuthoredProp model="terraceSofa" position={[0, 0.025, -0.22]} rotation={[0, 0, 0]} scale={[0.92, 0.92, 0.84]} />
    <AuthoredProp model="coffeeTable" position={[0, 0.025, 1.72]} rotation={[0, 0, 0]} scale={0.86} />
    <AuthoredProp model="brassVase" position={[0.38, 0.41, 1.7]} scale={0.72} visible={rich} />
    <AuthoredProp model="indoorPlant" position={[x < 0 ? -2.35 : 2.35, 0.025, -0.45]} scale={1.05} visible={rich} />
    <AuthoredProp model="indoorPlant" position={[x < 0 ? 2.25 : -2.25, 0.025, -0.65]} scale={0.85} visible={rich} />
  </group>;
}

const roofConsole: BoxDetail[] = [
  ["#361923", [0, .47, -.055], [4.42, .94, .97]],
  ["#bd9966", [0, .161, .438], [4.3, .027, .016]],
  ...Array.from({ length: 25 }, (_, index): BoxDetail => [
    index % 4 === 0 ? "#c49d62" : "#5e3e33", [(index - 12) * .17, .556, .437], [.083, .66, .032],
  ]),
];

const terraceShadows = [
  [-6.8, -4.6, 2.41, .83], [6.8, -4.6, 2.41, .83],
  [-6.8, -3.13, 1.31, .72], [6.8, -3.13, 1.31, .72],
  [0, -4.65, 2.51, .78],
] as const;

function Deck({ floor }: { floor: number }) {
  const isRoof = floor > 10;
  return <>
    {/* Honed dark granite PBR slab on Level 1, matte architectural basalt on open roof (no mirror hotspot). */}
    <mesh position={[0, -.18, 0]}>
      <boxGeometry args={[22, .36, 17.2]} />
      <GraniteFloorMaterial color={isRoof ? "#9aa0a8" : "#c6ccd4"} roughness={isRoof ? 0.72 : 0.48} />
    </mesh>
    {[-8.45, 8.45].map((z) => <group key={z}>
      <Block position={[0, .94, z]} size={[22, .1, .12]} color={gilt} metalness={.84} />
      <mesh position={[0, .44, z]}><boxGeometry args={[21.9, .91, .03]} /><meshPhysicalMaterial color="#a0bec7" transparent opacity={.18} depthWrite={false} roughness={.08} /></mesh>
      {isRoof && <mesh position={[0, .05, z - Math.sign(z) * .1]} userData={{ studioOcclusion: false }}><boxGeometry args={[21.6, .016, .022]} /><meshBasicMaterial color="#f0ca86" /></mesh>}
    </group>)}
    {[-10.9, 10.9].map((x) => <Block key={x} position={[x, .62, 0]} size={[.1, 1.24, 17.2]} color="#30252b" metalness={.52} />)}
    {[-7.2, 0, 7.2].map((x) => <Block key={x} position={[x, .009, 0]} size={[.028, .018, 16.6]} color={gilt} metalness={.86} />)}
  </>;
}

const deckLights = { upper: { y: 6 + 4.4, intensity: 48 }, roof: { y: 11.5 + 4.4, intensity: 22 } } as const;
const deckVisible = {
  upper: (y: number) => y >= 5.65 && y < 12.4,
  roof: (y: number, area: Area) => y >= 10.9 && (y < 20 || area === "rooftop"),
};

/**
 * The deck point light, mounted with the base lighting before any warmup stage. A hidden light leaves
 * three's light count, which changes every program key and relinks the whole scene mid-transition. One
 * always-visible light moves to the deck in view instead: every shader carries one extra light, not two
 * (three unrolls a block per light, so each light lengthens every program's compile). Where both decks
 * are drawn (camera y 10.9–12.4, in the lift) the camera is nearer the roof, so the roof keeps the light.
 */
export function DeckLights({ area }: { area: Area }) {
  const light = useRef<PointLight>(null);
  useFrame(({ camera }) => {
    if (!light.current) return;
    const y = camera.position.y;
    const deck = deckVisible.roof(y, area) ? deckLights.roof : deckVisible.upper(y) ? deckLights.upper : null;
    light.current.intensity = deck ? deck.intensity : 0;
    if (deck) light.current.position.y = deck.y;
  });
  return <pointLight ref={light} position={[0, deckLights.upper.y, 2]} intensity={0} distance={19} color="#ffe1ac" />;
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

export function HeadquartersDecks({ area, onSelect, founder, onVisit }: { onVisit: (slug: string) => void; founder?: boolean; area: Area; onSelect: (area: Area) => void }) {
  const { quality } = useSceneClock();
  const rich = quality.tier !== "low";
  const upper = useRef<Group>(null), roof = useRef<Group>(null);
  useFrame(({ camera }) => {
    if (upper.current) upper.current.visible = deckVisible.upper(camera.position.y);
    if (roof.current) roof.current.visible = deckVisible.roof(camera.position.y, area);
  });
  return <>
    <LiftCabin />
    <group ref={upper} position={[0, 6, 0]} visible={false}>
      <Deck floor={6} />
      {(Object.keys(boards) as (keyof typeof boards)[]).map((id) => <Exhibit key={id} id={id} interactive={area in boards} onSelect={onSelect} />)}
    </group>
    <group ref={roof} position={[0, 11.5, 0]} visible={false}>
      <Deck floor={11.5} />
      <ExecutiveOffice onVisit={onVisit} />
      {/* Honed Sydney sandstone rooftop terrace paving (Poly Haven CC0 PBR) raised above deck inlay to prevent z-fighting */}
      <mesh position={[0, .022, -4.46]}>
        <boxGeometry args={[17.8, .016, 4.35]} />
        <TerraceStoneMaterial />
      </mesh>
      <Block position={[0, .031, -2.28]} size={[17.85, .008, .03]} color={gilt} metalness={.85} />
      <Block position={[0, .031, -6.64]} size={[17.85, .008, .03]} color={gilt} metalness={.85} />
      <FixtureShadows fixtures={terraceShadows} height={.033} />
      {[-6.8, 6.8].map((x) => <TerraceSeating key={x} x={x} rich={rich} />)}
      <group position={[0, 0, -4.6]}>
        <DetailBoxes pieces={roofConsole} metalness={.22} roughness={.52} />
        <mesh position={[0, .98, -.055]}><boxGeometry args={[4.56, .095, 1.05]} /><MarbleMaterial /></mesh>
        <AuthoredProp model="brassVase" position={[1.45, 1.03, -.05]} scale={0.85} visible={rich} />
        <AuthoredProp model="botanicalFeature" position={[-1.45, 1.03, -.05]} scale={0.55} visible={rich} />
      </group>
      {!founder && <Hotspot area="rooftop" label="Start a project from the rooftop" position={[0, 1.25, -2.5]} onSelect={onSelect} />}
    </group>
  </>;
}
