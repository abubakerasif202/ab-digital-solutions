import { FloorBounce } from "./Interiors";
import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { DisplayImage } from "./Spaces";
import { screenTextureUrl } from "../studio-assets";
import type { Department } from "../departments";
import { Block } from "./Architecture";
import { AuthoredProp } from "./AuthoredProps";
import { VelvetMaterial, WalnutMaterial } from "./Materials";
import { DetailBoxes, FixtureShadows, type BoxDetail } from "./RoomDetails";
import { useSceneClock } from "../world/SceneClock";

type Workshop = Exclude<Department, "rooftop">;

const workshopFinishes = {
  development: { wall: "#1f3036", slat: "#48686d", worktop: "#8a6749", rug: "#1c2b2c", chair: "#254448" },
  automation: { wall: "#211e2a", slat: "#4a3d4d", worktop: "#3f444f", rug: "#201e27", chair: "#66283c" },
  marketing: { wall: "#382c26", slat: "#74543d", worktop: "#7e543c", rug: "#362820", chair: "#6e4e39" },
  creative: { wall: "#4c3b44", slat: "#7c5a63", worktop: "#bfa88e", rug: "#4c2834", chair: "#6d293e" },
} as const;

const ink = "#15181d";
const bronze = "#c49e5d";
const ivory = "#e2d4bf";

/** Ergonomic executive workstation & contoured task chair (batched via DetailBoxes). */
function workbench(x: number, top: string, seat: string): BoxDetail[] {
  return [
    // Architectural timber/obsidian desk carcass with brass shadow-gap reveal
    ...[-1,1].flatMap((s): BoxDetail[] => [
      [ink,[x+s*.76,.36,-.65],[.066,.69,.68]],
      [bronze,[x+s*.76,.048,-.65],[.072,.049,.69]],
    ]),
    [ink,[x,.61,-.994],[1.5,.18,.07]],
    [top, [x, .74, -.65], [1.78, .07, .84]],
    [bronze, [x, .655, -.218], [1.72, .022, .018]],
    // Leather writing pad, mouse and a bound swatch book, resting on the worktop.
    ["#182526", [x, .777, -.54], [1.06, .004, .40]],

    [seat, [x - .68, .791, -.48], [.19, .032, .26]],
    [ivory, [x - .68, .791, -.349], [.18, .019, .003]],
    [bronze, [x - .75, .808, -.48], [.012, .003, .255]],
    // Contoured executive task chair: seat cushion, sculpted high backrest, armrests & pedestal

    [ink,[x,.68,.46],[.073,.55,.033]],
    [bronze,[x,.88,.479],[.074,.021,.008]],
    ...[-1,1].flatMap((s): BoxDetail[] => [
      [ink,[x+s*.23,.048,.18],[.042,.072,.076]],
      [ink,[x,.048,.18+s*.23],[.076,.072,.042]],
    ]),
    [bronze, [x, .57, .42], [.34, .04, .035]],
    [ink, [x - .26, .59, .18], [.045, .045, .36]],
    [ink, [x + .26, .59, .18], [.045, .045, .36]],
    [ink, [x - .26, .51, .28], [.04, .16, .04]],
    [ink, [x + .26, .51, .28], [.04, .16, .04]],
    [bronze, [x, .24, .18], [.05, .38, .05]],
    [ink, [x, .035, .18], [.52, .045, .055]],
    [ink, [x, .035, .18], [.055, .045, .52]],
  ];
}

// One keyboard per seat, even when the desk has two displays. The space bar
// spans six switches. All keycaps stay in the existing equipment draw call.
function keyboard(x: number): BoxDetail[] {
  return [
    [ink, [x, .789, -.55], [.42, .02, .14]],
    [bronze, [x, .788, -.479], [.405, .003, .003]],
    ...Array.from({length: 56}, (_, i) => i).filter(i => i < 46 || i > 51).map((i): BoxDetail => [
      i === 0 ? "#b3122e" : i === 41 ? ivory : i > 41 ? "#414650" : "#76858e",
      [x - .195 + i % 14 * .03, .805, -.595 + Math.floor(i / 14) * .03], [.026, .012, .026],
    ]),
    [ivory, [x, .805, -.505], [.176, .012, .026]],
  ];
}

function monitor(x: number, portrait = false): BoxDetail[] {
  const width = portrait ? .34 : .54;
  const height = portrait ? .54 : .34;
  return [
    [ink, [x, .9 + height / 2, -.96], [width, height, .04]],
    [bronze, [x, .904, -.939], [width - .016, .004, .003]],
    [ink, [x, .787, -.96], [.24, .024, .16]],
    [bronze, [x, .922, -1.006], [.049, .246, .03]],
    [ink, [x, 1.025, -.985], [.095, .084, .035]],
    // Rear cable sleeve drops into the under-desk raceway.
    [ink, [x, .851, -1.078], [.014, .382, .014]],
    [ink, [x, 1.035, -1.049], [.014, .014, .065]],
    [ink, [x, .665, -1.045], [.14, .041, .079]],
  ];
}

// Syntax-colour bands on the portrait development display. No textures,
// font downloads, canvas updates or per-line draw calls.
const editor: BoxDetail[] = [
  ["#102239", [-2.58, 1.17, -.936], [.31, .5, .008]],
  ["#29445a", [-2.705, 1.17, -.93], [.045, .494, .004]],
  ...Array.from({ length: 19 }, (_, i): BoxDetail => {
    const indent = [0, 1, 2, 2, 1, 0][i % 6];
    const length = .055 + (i * 7 % 11) * .013;
    return [["#e99c81", "#79dbce", "#d3d7ed", "#b49cfe"][i % 4],
      [-2.675 + indent * .019 + length / 2, 1.387 - i * .022, -.93], [length, .007, .004]];
  }),
  ["#4cb8bd", [-2.58, .935, -.93], [.305, .019, .004]],
];

function monitorPixels(x: number, color: string): BoxDetail[] {
  return [
    ["#142029", [x, 1.07, -.936], [.505, .295, .009]],
    [color, [x, 1.168, -.93], [.43, .012, .006]],
    ...[.26, .19, .35, .22].map((width, i): BoxDetail => [
      i % 2 ? ivory : color, [x - .205 + width / 2, 1.108 - i * .04, -.929], [width, .009, .005],
    ]),
  ];
}

const equipment: Record<Workshop, BoxDetail[]> = {
  development: [
    ...monitor(-2.58, true), ...monitor(-1.98), ...monitor(2.28),
    ...keyboard(-2.27), ...keyboard(2.27),
    [ink, [2.88, .92, -.91], [.22, .29, .32]],
    [ivory, [2.84, .79, -.46], [.18, .03, .22]],
    [bronze, [2.9, .809, -.46], [.012, .008, .18]],
    ...Array.from({length: 7}, (_, i): BoxDetail => [
      "#606d77", [2.815, .8055, -.531 + i * .021], [.09 + i % 3 * .012, .001, .003],
    ]),
  ],
  automation: [
    [ink, [-2.27, .7, -.78], [1.78, 1.4, 1.12]],
    [bronze, [-2.27, 1.43, -.78], [1.81, .04, 1.14]],
    ...[-2.68, -1.87].flatMap((x) => Array.from({ length: 7 }, (_, index): BoxDetail => [
      index % 2 ? "#2d2c36" : "#202128", [x, .27 + index * .148, -.205], [.73, .12, .045],
    ])),
    ...monitor(2.27), ...keyboard(2.27),
    [ink, [2.91, .92, -.92], [.22, .285, .33]],
  ],
  marketing: [
    ...monitor(-2.58), ...monitor(-1.98), ...monitor(2.08),
    ...keyboard(-2.27), ...keyboard(2.08),
    [ivory, [2.84, .787, -.56], [.32, .024, .28]],
    ...[.33, .29, .31].map((length, index): BoxDetail => [
      index === 2 ? "#85402e" : bronze, [2.84, .807 + index * .016, -.56], [length, .016, .23],
    ]),
    [ink, [2.61, 1.02, -1.02], [.77, .45, .065]],
    [bronze, [2.63, .871, -1.01], [.04, .18, .04]],
  ],
  creative: [
    [ink, [-2.27, .796, -.61], [.75, .026, .49]],
    [ivory, [-2.22, .815, -.63], [.48, .016, .37]],
    ...["#1a191b", "#7f253b", "#c9a45c", "#e7d8be"].map((color, index): BoxDetail => [
      color, [-2.411 + index * .12, .826, -.644], [.107, .008, .29],
    ]),
    [ink, [2.35, .82, -.72], [.62, .07, .45]],
    [bronze, [2.35, .858, -.72], [.59, .02, .43]],
    [ivory, [2.35, .87, -.72], [.5, .018, .36]],
    [bronze, [2.92, 1.006, -1.005], [.019, .42, .022]],
    [bronze, [2.79, 1.209, -1.005], [.29, .019, .022]],
    [ink, [2.67, 1.17, -1.005], [.22, .08, .18]],
  ],
};

const displays: Record<Workshop, BoxDetail[]> = {
  development: [...editor, ...monitorPixels(-1.98, "#72c7be"), ...monitorPixels(2.28, "#72c7be")],
  automation: [
    ...monitorPixels(2.27, "#e24d72"),
    ...[-2.68, -1.87].flatMap((x) => Array.from({ length: 7 }, (_, index): BoxDetail => [
      index % 3 ? "#e04169" : "#e8ba78", [x - .22, .27 + index * .148, -.177], [.19, .023, .012],
    ])),
  ],
  marketing: [
    ...[-2.58, -1.98, 2.08].flatMap((x) => monitorPixels(x, "#e2b874")),
    ["#b7a388", [2.61, 1.02, -.982], [.695, .385, .015]],
    ...[.12, .19, .16, .24, .29].map((height, index): BoxDetail => [
      "#8b3d4a", [2.36 + index * .119, .86 + height / 2, -.975], [.06, height, .008],
    ]),
  ],
  creative: [[ivory, [2.67, 1.124, -1.005], [.17, .018, .13]]],
};

const architecture = Object.fromEntries(Object.entries(workshopFinishes).map(([id, finish]) => [id, [
  [finish.wall, [-3.16, 1.72, -1.74], [.18, 3.44, .58]],
  [finish.wall, [3.16, 1.72, -1.74], [.18, 3.44, .58]],
  [bronze, [0, .072, -1.97], [6.33, .14, .06]],
  [finish.wall, [0, 3.48, -1.5], [6.5, .14, 1.24]],
  ...[-1, 1].flatMap((side) => Array.from({ length: 13 }, (_, i): BoxDetail => [
    i % 4 === 0 ? bronze : finish.slat, [side * (1.855 + i * .102), 2.12, -1.981], [.034, 2.54, .035],
  ])),
] satisfies BoxDetail[]])) as Record<Workshop, BoxDetail[]>;

const benches: Record<Workshop, BoxDetail[]> = {
  development: [-2.27, 2.27].flatMap((x) => workbench(x, workshopFinishes.development.worktop, workshopFinishes.development.chair)),
  automation: workbench(2.27, workshopFinishes.automation.worktop, workshopFinishes.automation.chair),
  marketing: [-2.27, 2.27].flatMap((x) => workbench(x, workshopFinishes.marketing.worktop, workshopFinishes.marketing.chair)),
  creative: [-2.27, 2.27].flatMap((x) => workbench(x, workshopFinishes.creative.worktop, workshopFinishes.creative.chair)),
};

const canopyLights: BoxDetail[] = [
  ["#f8d9a6", [0, 3.405, -1.15], [6.15, .018, .025]],
  ["#f6ce98", [-2.29, 3.405, -1.57], [1.42, .018, .045]],
  ["#f6ce98", [2.29, 3.405, -1.57], [1.42, .018, .045]],
];

const workshopShadows = [
  [-2.27, -.66, 1.17, .63], [2.27, -.66, 1.17, .63],
  [-2.27, .18, .44, .44], [2.27, .18, .44, .44],
  [0, -1.6, 1.38, .52],
] as const;
const automationShadows = workshopShadows.filter((_, index) => index !== 2);

function Upholstery({ id }: { id: Workshop }) {
  const geometry = useMemo(() => {
    const pads = (id === "automation" ? [2.27] : [-2.27,2.27]).flatMap(x => [
      new RoundedBoxGeometry(.52,.094,.48,2,.046).translate(x,.45,.17),
      new RoundedBoxGeometry(.48,.21,.088,2,.043).rotateX(.05).translate(x,.62,.383),
      new RoundedBoxGeometry(.49,.34,.095,2,.046).rotateX(.14).translate(x,.903,.411),
      new RoundedBoxGeometry(.31,.127,.088,2,.042).translate(x,1.151,.425),
      ...(id === "creative" ? [] : [new RoundedBoxGeometry(.072,.035,.113,2,.017).translate(x+.36,.7965,-.55)]),
    ]);
    const merged = mergeGeometries(pads);
    pads.forEach(pad => pad.dispose());
    return merged;
  }, [id]);
  return <mesh geometry={geometry}><VelvetMaterial color={workshopFinishes[id].chair}/></mesh>;
}

// Static editor texture: no per-frame uploads. The instanced colour bands
// behind it remain the low-tier and unavailable-context fallback.
function DevelopmentScreen() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 416;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#101c32";
    ctx.fillRect(0, 0, 256, 416);
    ctx.font = "15px monospace";
    const lines = [
      "// harbour.ts", "", "const tide = (t) =>", "  Math.sin(t / 2);", "",
      "function skyline(t) {", "  const water = tide(t);", "  return {", "    colour: 'indigo',",
      "    reflection: water,", "    light: 'gold'", "  };", "}", "", "skyline(0);",
    ];
    lines.forEach((line, i) => {
      ctx.fillStyle = "#91a5bc";
      ctx.fillText(String(i + 1).padStart(2, "0"), 4, 24 + i * 25);
      ctx.fillStyle = ["#72e1e0", "#ffbca4", "#e7ebff", "#d7acff"][i % 4];
      ctx.fillText(line, 30, 24 + i * 25);
    });
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
  }, []);
  useEffect(() => () => texture?.dispose(), [texture]);
  if (!texture) return null;
  return <mesh position={[-2.58,1.17,-.923]}>
    <planeGeometry args={[.31,.5]} />
    <meshBasicMaterial map={texture} toneMapped={false} />
  </mesh>;
}

export function DepartmentFurnishings({ id }: { id: Workshop }) {
  const { quality } = useSceneClock();
  const rich = quality.tier !== "low";
  return <>
    {/* Smoked walnut / finish back wall */}
    {id === "marketing" ? (
      <mesh position={[0, 1.76, -2.08]}><boxGeometry args={[6.46, 3.52, .16]} /><WalnutMaterial color="#8e7765" /></mesh>
    ) : (
      <Block position={[0, 1.76, -2.08]} size={[6.46, 3.52, .16]} color={workshopFinishes[id].wall} metalness={.14} roughness={.64} />
    )}
    <DetailBoxes pieces={architecture[id]} metalness={.16} roughness={.62} />
    <Upholstery id={id}/>
    {id !== "automation" && <FloorBounce room="work"/>}
    <DetailBoxes pieces={benches[id]} metalness={.18} roughness={.56} />
    <DetailBoxes pieces={equipment[id]} metalness={.22} roughness={.42} />
    <DetailBoxes pieces={displays[id]} luminous />
    {id === "development" && rich && <DevelopmentScreen />}
    {(id === "development" || id === "marketing") && rich &&
      <group position={[-1.98,1.07,-.943]} scale={[.149,.126,.15]}>
        <DisplayImage image={screenTextureUrl(id === "development" ? "hf-removals-adelaide" : "wild-pest-solutions",false)} dimmed={false}/>
      </group>}
    <DetailBoxes pieces={canopyLights} luminous />
    {/* Bespoke Poly Haven CC0 accents give each department its own studio character */}
    {id === "development" && (
      <>
        <AuthoredProp model="indoorPlant" position={[-2.92, 0.02, -1.45]} scale={0.78} visible={rich} />
        <AuthoredProp model="pendantLamp" position={[0, 3.12, -1.35]} scale={0.65} visible={rich} />
      </>
    )}
    {id === "automation" && (
      <>
        <AuthoredProp model="pendantLamp" position={[0, 3.12, -1.35]} scale={0.68} visible={rich} />
        <AuthoredProp model="brassVase" position={[0.92, 0.87, -1.67]} scale={0.75} visible={rich} />
      </>
    )}
    {id === "marketing" && (
      <>
        <AuthoredProp model="botanicalFeature" position={[-2.85, 0.78, -0.82]} scale={0.44} visible={rich} />
        <AuthoredProp model="brassVase" position={[0.88, 0.87, -1.67]} scale={0.82} visible={rich} />
      </>
    )}
    {id === "creative" && (
      <>
        <AuthoredProp model="botanicalFeature" position={[-2.88, 0.78, -0.85]} scale={0.46} visible={rich} />
        <AuthoredProp model="pendantLamp" position={[0, 3.12, -1.35]} scale={0.68} visible={rich} />
      </>
    )}
    <mesh position={[0, .022, -.05]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[6.48, 3.6]} />
      <VelvetMaterial color={workshopFinishes[id].rug} />
    </mesh>
    <FixtureShadows fixtures={id === "automation" ? automationShadows : workshopShadows} height={.025} />
  </>;
}
