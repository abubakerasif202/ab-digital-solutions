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
    [ink, [x, .36, -.69], [1.62, .66, .69]],
    [top, [x, .74, -.65], [1.78, .07, .84]],
    [bronze, [x, .655, -.218], [1.72, .022, .018]],
    // Contoured executive task chair: seat cushion, sculpted high backrest, armrests & pedestal
    [seat, [x, .45, .17], [.52, .085, .48]],
    [seat, [x, .76, .40], [.48, .54, .065]],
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

function monitor(x: number): BoxDetail[] {
  return [
    [ink, [x, 1.07, -.96], [.54, .34, .04]],
    [bronze, [x, .865, -.96], [.042, .16, .05]],
    [ink, [x, .793, -.96], [.24, .024, .16]],
    [ink, [x, .79, -.55], [.42, .02, .14]],
  ];
}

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
    ...monitor(-2.58), ...monitor(-1.98), ...monitor(2.28),
    [ink, [2.88, .92, -.91], [.22, .29, .32]],
    [ivory, [2.72, .792, -.48], [.26, .024, .21]],
  ],
  automation: [
    [ink, [-2.27, .7, -.78], [1.78, 1.4, 1.12]],
    [bronze, [-2.27, 1.43, -.78], [1.81, .04, 1.14]],
    ...[-2.68, -1.87].flatMap((x) => Array.from({ length: 7 }, (_, index): BoxDetail => [
      index % 2 ? "#2d2c36" : "#202128", [x, .27 + index * .148, -.205], [.73, .12, .045],
    ])),
    ...monitor(2.27),
    [ink, [2.91, .92, -.92], [.22, .285, .33]],
  ],
  marketing: [
    ...monitor(-2.58), ...monitor(-1.98), ...monitor(2.08),
    [ivory, [2.66, .8, -.56], [.37, .024, .28]],
    ...[.33, .29, .31].map((length, index): BoxDetail => [
      index === 2 ? "#85402e" : bronze, [2.66, .817 + index * .014, -.56], [length, .016, .23],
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
  development: [-2.58, -1.98, 2.28].flatMap((x) => monitorPixels(x, "#72c7be")),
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
    <DetailBoxes pieces={benches[id]} metalness={.18} roughness={.56} />
    <DetailBoxes pieces={equipment[id]} metalness={.22} roughness={.42} />
    <DetailBoxes pieces={displays[id]} luminous />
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
