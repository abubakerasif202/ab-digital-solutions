import type { Department } from "../departments";
import { Block } from "./Architecture";
import { DetailBoxes, FixtureShadows, type BoxDetail } from "./RoomDetails";

type Workshop = Exclude<Department, "rooftop">;

const workshopFinishes = {
  development: { wall: "#263b42", slat: "#507176", worktop: "#a87c54", rug: "#243634" },
  automation: { wall: "#292733", slat: "#534653", worktop: "#525762", rug: "#292730" },
  marketing: { wall: "#493a31", slat: "#7c573e", worktop: "#8f5d40", rug: "#48352a" },
  creative: { wall: "#65545c", slat: "#88646d", worktop: "#c9b69e", rug: "#643743" },
} as const;

const ink = "#171b20";
const bronze = "#ad8959";
const ivory = "#ddcdb6";

function workbench(x: number, top: string, seat: string): BoxDetail[] {
  return [
    [ink, [x, .36, -.69], [1.62, .66, .69]],
    [top, [x, .74, -.65], [1.78, .075, .84]],
    [bronze, [x, .655, -.218], [1.7, .023, .018]],
    [seat, [x, .43, .162], [.47, .11, .45]],
    [ink, [x, .23, .162], [.06, .38, .06]],
    [ink, [x, .034, .162], [.43, .052, .31]],
  ];
}

function monitor(x: number): BoxDetail[] {
  return [
    [ink, [x, 1.07, -.96], [.5, .33, .05]],
    [bronze, [x, .865, -.96], [.045, .16, .055]],
    [ink, [x, .793, -.96], [.22, .028, .16]],
    [ink, [x, .79, -.55], [.41, .024, .14]],
  ];
}

function monitorPixels(x: number, color: string): BoxDetail[] {
  return [
    ["#1b2730", [x, 1.07, -.93], [.463, .287, .009]],
    [color, [x, 1.163, -.924], [.39, .012, .006]],
    ...[.24, .17, .32, .21].map((width, i): BoxDetail => [
      i % 2 ? ivory : color, [x - .187 + width / 2, 1.105 - i * .039, -.923], [width, .009, .005],
    ]),
  ];
}

const equipment: Record<Workshop, BoxDetail[]> = {
  development: [
    ...monitor(-2.57), ...monitor(-2), ...monitor(2.28),
    [ink, [2.86, .917, -.91], [.22, .28, .32]],
    [ivory, [2.72, .792, -.48], [.26, .027, .21]],
  ],
  automation: [
    [ink, [-2.27, .7, -.78], [1.78, 1.4, 1.12]],
    [bronze, [-2.27, 1.43, -.78], [1.81, .04, 1.14]],
    ...[-2.68, -1.87].flatMap((x) => Array.from({ length: 7 }, (_, index): BoxDetail => [
      index % 2 ? "#34333d" : "#26272e", [x, .27 + index * .148, -.205], [.73, .12, .045],
    ])),
    ...monitor(2.27),
    [ink, [2.91, .92, -.92], [.22, .285, .33]],
  ],
  marketing: [
    ...monitor(-2.58), ...monitor(-2.01), ...monitor(2.08),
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
    ...["#1a191b", "#7f253b", "#ab8850", "#e7d8be"].map((color, index): BoxDetail => [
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
  development: [-2.57, -2, 2.28].flatMap((x) => monitorPixels(x, "#70beb7")),
  automation: [
    ...monitorPixels(2.27, "#dd5678"),
    ...[-2.68, -1.87].flatMap((x) => Array.from({ length: 7 }, (_, index): BoxDetail => [
      index % 3 ? "#da476c" : "#e4b477", [x - .22, .27 + index * .148, -.177], [.19, .023, .012],
    ])),
  ],
  marketing: [
    ...[-2.58, -2.01, 2.08].flatMap((x) => monitorPixels(x, "#dbb271")),
    ["#b7a388", [2.61, 1.02, -.982], [.695, .385, .015]],
    ...[.12, .19, .16, .24, .29].map((height, index): BoxDetail => [
      "#7a483d", [2.36 + index * .119, .86 + height / 2, -.975], [.06, height, .008],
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
  development: [-2.27, 2.27].flatMap((x) => workbench(x, workshopFinishes.development.worktop, "#31565a")),
  automation: workbench(2.27, workshopFinishes.automation.worktop, "#6d3e50"),
  marketing: [-2.27, 2.27].flatMap((x) => workbench(x, workshopFinishes.marketing.worktop, "#825d46")),
  creative: [-2.27, 2.27].flatMap((x) => workbench(x, workshopFinishes.creative.worktop, "#794957")),
};

const canopyLights: BoxDetail[] = [
  ["#f7d5a2", [0, 3.405, -1.15], [6.15, .018, .025]],
  ["#f5cb95", [-2.29, 3.405, -1.57], [1.42, .018, .045]],
  ["#f5cb95", [2.29, 3.405, -1.57], [1.42, .018, .045]],
];

const workshopShadows = [
  [-2.27, -.66, 1.17, .63], [2.27, -.66, 1.17, .63],
  [-2.27, .162, .38, .35], [2.27, .162, .38, .35],
  [0, -1.6, 1.38, .52],
] as const;
const automationShadows = workshopShadows.filter((_, index) => index !== 2);

export function DepartmentFurnishings({ id }: { id: Workshop }) {
  return <>
    <Block position={[0, 1.76, -2.08]} size={[6.46, 3.52, .16]} color={workshopFinishes[id].wall} metalness={.12} roughness={.68} />
    <DetailBoxes pieces={architecture[id]} metalness={.12} roughness={.68} />
    <DetailBoxes pieces={benches[id]} metalness={.12} roughness={.62} />
    <DetailBoxes pieces={equipment[id]} metalness={.18} roughness={.46} />
    <DetailBoxes pieces={displays[id]} luminous />
    <DetailBoxes pieces={canopyLights} luminous />
    <mesh position={[0, .022, -.05]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[6.48, 3.6]} />
      <meshStandardMaterial color={workshopFinishes[id].rug} roughness={.97} />
    </mesh>
    <FixtureShadows fixtures={id === "automation" ? automationShadows : workshopShadows} height={.025} />
  </>;
}
