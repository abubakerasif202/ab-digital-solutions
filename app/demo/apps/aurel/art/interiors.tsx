import type { ArtParams, ShotKind } from "../types";
import { Finish, H, Outlook, SKY, Sky, SkyDefs, Tree, W, hsl, mulberry } from "./shared";

interface Props {
  id: string;
  art: ArtParams;
  shot: ShotKind;
}

function Room({ id, art, floor = 660, wall }: { id: string; art: ArtParams; floor?: number; wall: string }) {
  const boards = Array.from({ length: 9 }, (_, i) => i);
  return (
    <g>
      <rect width={W} height={floor} fill={wall} />
      <rect width={W} height={floor} fill={`url(#${id}-shade)`} opacity="0.25" />
      <rect y={floor} width={W} height={H - floor} fill={hsl(art.hue, 22, 36)} />
      {boards.map((i) => (
        <path key={i} d={`M${800 + (i - 4) * 40} ${floor} L${800 + (i - 4) * 260} ${H}`} stroke="#000" strokeOpacity="0.12" strokeWidth="2" />
      ))}
      <rect y={floor} width={W} height="10" fill="#000" opacity="0.22" />
      <rect y={floor - 24} width={W} height="24" fill={hsl(art.hue, 10, 90)} />
      <rect y={floor + 10} width={W} height={H - floor} fill={`url(#${id}-lit)`} opacity="0.1" />
    </g>
  );
}

function Window({ id, art, x, y, w, h, clip, frame = "#17191e" }: { id: string; art: ArtParams; x: number; y: number; w: number; h: number; clip: string; frame?: string }) {
  return (
    <g>
      <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} fill={frame} />
      <Outlook id={id} clip={clip} tone={art.sky} kind={art.outlook} x={x} y={y} w={w} h={h} seed={art.seed} />
      {[1, 2].map((i) => (
        <rect key={i} x={x + (w / 3) * i - 3} y={y} width="6" height={h} fill={frame} />
      ))}
      <rect x={x} y={y + h * 0.5} width={w} height="5" fill={frame} />
    </g>
  );
}

function Pendants({ xs, y = 0, glow }: { xs: number[]; y?: number; glow: string }) {
  return (
    <g>
      {xs.map((x) => (
        <g key={x}>
          <rect x={x - 1.5} y={y} width="3" height="170" fill="#111" />
          <path d={`M${x - 36} 200 a36 36 0 0 1 72 0Z`} fill="#1b1d22" />
          <ellipse cx={x} cy="204" rx="30" ry="6" fill={glow} />
          <circle cx={x} cy="240" r="90" fill={glow} opacity="0.12" />
        </g>
      ))}
    </g>
  );
}

function Living({ id, art }: Props) {
  const wall = hsl(art.hue, 14, 86);
  const sofa = hsl(art.hue + 200, 16, 30);
  return (
    <g>
      <Room id={id} art={art} wall={wall} />
      <Window id={id} art={art} x={820} y={80} w={660} h={500} clip={`${id}-w1`} />
      <rect x="120" y="150" width="360" height="260" fill="#f3efe6" />
      <rect x="140" y="170" width="320" height="220" fill={hsl(art.hue, 40, 38)} />
      <circle cx="300" cy="280" r="70" fill={hsl(art.hue + 40, 50, 62)} opacity="0.85" />
      <path d="M140 390 Q300 300 460 390Z" fill={hsl(art.hue - 20, 36, 26)} opacity="0.8" />
      <Pendants xs={[560, 640]} glow="#ffe3ad" />
      <ellipse cx="640" cy="810" rx="470" ry="86" fill={hsl(art.hue + 20, 20, 74)} />
      <rect x="250" y="560" width="620" height="170" rx="20" fill={sofa} />
      <rect x="230" y="600" width="70" height="180" rx="18" fill={hsl(art.hue + 200, 16, 24)} />
      <rect x="820" y="600" width="70" height="180" rx="18" fill={hsl(art.hue + 200, 16, 24)} />
      <rect x="290" y="520" width="170" height="90" rx="14" fill={hsl(art.hue + 20, 40, 60)} />
      <rect x="680" y="530" width="150" height="80" rx="14" fill={hsl(art.hue + 160, 30, 74)} />
      <rect x="360" y="770" width="360" height="52" rx="8" fill="#e8e1d2" />
      <rect x="360" y="822" width="360" height="12" fill="#6b5d48" />
      <rect x="1220" y="590" width="9" height="230" fill="#222" />
      <path d="M1180 590 a50 40 0 0 1 100 0Z" fill="#f7efde" />
      <circle cx="1230" cy="610" r="70" fill="#ffe3ad" opacity="0.22" />
      <rect x="1400" y="720" width="70" height="100" rx="8" fill="#a0633f" />
      <path d="M1435 720 q-70 -80 -20 -150 q30 70 20 150 q60 -90 90 -50 q-60 40 -90 50Z" fill="#3c5a3c" />
      <Finish id={id} />
    </g>
  );
}

function Kitchen({ id, art }: Props) {
  const wall = hsl(art.hue, 10, 90);
  const cab = hsl(art.hue + 190, 12, 22);
  return (
    <g>
      <Room id={id} art={art} wall={wall} />
      <rect x="60" y="80" width="660" height="300" fill={cab} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={72 + i * 163} y="92" width="154" height="276" fill={hsl(art.hue + 190, 12, 26)} stroke="#000" strokeOpacity="0.2" />
      ))}
      <rect x="60" y="400" width="660" height="260" fill={cab} />
      <rect x="40" y="388" width="700" height="18" fill="#efe9dc" />
      <rect x="260" y="220" width="200" height="80" fill="#0c0d10" opacity="0.5" />
      <path d="M740 80 H1500 V120 H740Z" fill={cab} opacity="0" />
      <Window id={id} art={art} x={860} y={120} w={560} h={380} clip={`${id}-w1`} />
      <Pendants xs={[760, 1000, 1240]} glow="#ffe3ad" />
      <rect x="560" y="640" width="900" height="26" fill="#f4eee0" />
      <rect x="580" y="666" width="860" height="200" fill={cab} />
      <rect x="580" y="666" width="860" height="200" fill={`url(#${id}-shade)`} opacity="0.5" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={660 + i * 270} y="560" width="110" height="26" rx="8" fill={hsl(art.hue + 20, 40, 52)} />
          <rect x={712 + i * 270} y="586" width="6" height="170" fill="#222" />
          <rect x={680 + i * 270} y="754" width="70" height="8" rx="4" fill="#222" />
        </g>
      ))}
      <ellipse cx="900" cy="630" rx="30" ry="10" fill="#fff" opacity="0.5" />
      <circle cx="900" cy="618" r="26" fill="#d9a066" />
      <rect x="1180" y="590" width="10" height="50" fill="#334" />
      <Finish id={id} />
    </g>
  );
}

function Bedroom({ id, art }: Props) {
  const wall = hsl(art.hue, 12, 82);
  const linen = hsl(art.hue + 30, 10, 94);
  return (
    <g>
      <Room id={id} art={art} wall={wall} />
      <Window id={id} art={art} x={1000} y={90} w={460} h={470} clip={`${id}-w1`} />
      <path d="M940 60 V640 H1010 V60Z" fill="#f3eee3" opacity="0.85" />
      <path d="M1480 60 V640 H1410 V60Z" fill="#f3eee3" opacity="0.85" />
      <rect x="140" y="150" width="620" height="440" fill={hsl(art.hue + 10, 20, 70)} />
      <rect x="170" y="180" width="560" height="380" fill={hsl(art.hue, 12, 90)} />
      <circle cx="450" cy="372" r="110" fill={hsl(art.hue + 20, 46, 58)} opacity="0.8" />
      <rect x="210" y="420" width="760" height="300" rx="10" fill={hsl(art.hue + 180, 10, 30)} />
      <rect x="230" y="500" width="720" height="260" rx="16" fill={linen} />
      <rect x="230" y="590" width="720" height="60" fill={hsl(art.hue + 190, 14, 34)} />
      <rect x="250" y="480" width="210" height="80" rx="20" fill="#fff" />
      <rect x="500" y="480" width="210" height="80" rx="20" fill="#fff" />
      <rect x="740" y="500" width="190" height="70" rx="14" fill={hsl(art.hue + 30, 40, 60)} />
      {[90, 1000].map((x) => (
        <g key={x}>
          <rect x={x} y="590" width="110" height="150" fill="#2b2724" />
          <rect x={x + 40} y="500" width="8" height="90" fill="#222" />
          <path d={`M${x + 10} 500 a34 34 0 0 1 68 0Z`} fill="#f7efde" />
          <circle cx={x + 44} cy="520" r="62" fill="#ffe3ad" opacity="0.22" />
        </g>
      ))}
      <ellipse cx="620" cy="860" rx="640" ry="84" fill={hsl(art.hue + 20, 14, 72)} opacity="0.9" />
      <Finish id={id} />
    </g>
  );
}

function View({ id, art }: Props) {
  const rand = mulberry(art.seed);
  return (
    <g>
      <SkyDefs id={id} tone={art.sky} />
      <Outlook id={id} clip={`${id}-w1`} tone={art.sky} kind={art.outlook} x={0} y={0} w={W} h={760} seed={art.seed} />
      <rect y="720" width={W} height="280" fill={hsl(art.hue, 12, 70)} />
      <rect y="720" width={W} height="14" fill="#2a2a2a" />
      <rect y="560" width={W} height="170" fill="#fff" opacity="0.07" />
      {Array.from({ length: 18 }, (_, i) => (
        <rect key={i} x={i * 100 + 40} y="580" width="3" height="140" fill="#fff" opacity="0.45" />
      ))}
      <rect y="574" width={W} height="10" fill="#e8e6e0" />
      <rect x="300" y="780" width="360" height="26" rx="12" fill="#f1ecdf" />
      <rect x="320" y="806" width="8" height="90" fill="#333" />
      <rect x="630" y="806" width="8" height="90" fill="#333" />
      <rect x="900" y="800" width="280" height="14" fill="#9a7b50" />
      <rect x="930" y="814" width="8" height="80" fill="#333" />
      <rect x="1140" y="814" width="8" height="80" fill="#333" />
      <circle cx="1040" cy="778" r="28" fill="#fff" opacity="0.4" />
      <path d="M1400 800 q-60 -120 -10 -230 q40 110 10 230 q70 -90 110 -40 q-80 40 -110 40Z" fill="#3c5a3c" />
      {rand() > 0.5 ? <Tree x={170} y={760} s={0.6} /> : null}
      <Finish id={id} />
    </g>
  );
}

function Garden({ id, art }: Props) {
  const stone = hsl(art.hue, 8, 80);
  return (
    <g>
      <SkyDefs id={id} tone={art.sky} />
      <Sky id={id} tone={art.sky} h={560} />
      <path d="M0 560 Q400 480 900 540 T1600 520 V620 H0Z" fill="#2d4430" />
      <Tree x={1380} y={560} s={1.5} />
      <Tree x={1180} y={580} s={1.1} tone="#27422b" />
      <rect x="0" y="330" width="560" height="380" fill="#22252b" />
      <rect x="0" y="318" width="580" height="14" fill={stone} />
      <rect x="40" y="420" width="470" height="250" fill="#14161b" />
      <rect x="48" y="428" width="454" height="234" fill={`url(#${id}-lit)`} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={160 + i * 110} y="428" width="4" height="234" fill="#1b1d22" />
      ))}
      <rect y="670" width={W} height="330" fill={stone} />
      <path d="M300 780 H1500 L1560 960 H240Z" fill={`url(#${id}-sky)`} />
      <path d="M300 780 H1500 L1560 960 H240Z" fill="#0b2a3a" opacity="0.3" />
      <path d="M340 800 H1460" stroke="#fff" strokeOpacity="0.4" strokeWidth="4" />
      <path d="M200 700 H1600 V730 H200Z" fill="#d3ccbe" />
      {[0, 1].map((i) => (
        <g key={i}>
          <rect x={900 + i * 260} y="740" width="170" height="14" rx="7" fill="#f1ecdf" transform={`rotate(-10 ${985 + i * 260} 747)`} />
          <rect x={920 + i * 260} y="752" width="6" height="40" fill="#555" />
        </g>
      ))}
      <ellipse cx="1190" cy="930" rx="460" ry="20" fill="#000" opacity="0.12" />
      <Finish id={id} />
    </g>
  );
}

export function Interior({ id, art, shot }: Props) {
  const p = SKY[art.sky];
  void p;
  const scene = shot === "kitchen" ? <Kitchen id={id} art={art} shot={shot} /> : shot === "bedroom" ? <Bedroom id={id} art={art} shot={shot} /> : shot === "view" ? <View id={id} art={art} shot={shot} /> : shot === "garden" ? <Garden id={id} art={art} shot={shot} /> : <Living id={id} art={art} shot={shot} />;
  const needsDefs = shot !== "view" && shot !== "garden";
  return (
    <g>
      {needsDefs ? <SkyDefs id={id} tone={art.sky} /> : null}
      {scene}
    </g>
  );
}
