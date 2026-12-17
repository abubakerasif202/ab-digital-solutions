import type { ArtParams } from "../types";
import { H, SKY, Sky, SkyDefs, Tree, W, Finish, hsl, mulberry } from "./shared";

interface Props {
  id: string;
  art: ArtParams;
}

function Windows({ id, x, y, w, h, cols, rows, gap = 6, lit = true, seed = 1 }: { id: string; x: number; y: number; w: number; h: number; cols: number; rows: number; gap?: number; lit?: boolean; seed?: number }) {
  const rand = mulberry(seed);
  const cw = (w - gap * (cols + 1)) / cols;
  const ch = (h - gap * (rows + 1)) / rows;
  const cells = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const on = lit && rand() > 0.38;
      cells.push(<rect key={`${r}-${c}`} x={x + gap + c * (cw + gap)} y={y + gap + r * (ch + gap)} width={cw} height={ch} fill={on ? `url(#${id}-lit)` : "#1f2430"} opacity={on ? 0.95 : 0.85} />);
    }
  }
  return <g>{cells}</g>;
}

function Modern({ id, art }: Props) {
  const rand = mulberry(art.seed);
  const stone = hsl(art.hue, 10, 80);
  const shift = rand() * 70;
  return (
    <g>
      <path d={`M0 640 Q300 560 620 610 T1200 590 T1600 620 V800 H0Z`} fill={SKY[art.sky].far} opacity="0.8" />
      <rect y="700" width={W} height="300" fill="#2a3a2c" />
      <rect y="700" width={W} height="40" fill="#34493a" />
      <rect x="180" y="640" width="1240" height="26" fill="#cfc8ba" opacity="0.9" />
      <rect x={250 + shift / 3} y="500" width="880" height="170" fill={stone} />
      <rect x={290 + shift / 3} y="530" width="800" height="130" fill="#14161b" />
      <rect x={298 + shift / 3} y="536" width="784" height="118" fill={`url(#${id}-lit)`} />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={298 + shift / 3 + i * 98} y="536" width="4" height="118" fill="#1b1d22" />
      ))}
      <rect x={298 + shift / 3} y="590" width="784" height="8" fill="#000" opacity="0.1" />
      <rect x={450} y="376" width={960 - shift} height="116" fill="#22252b" />
      <rect x={430} y="362" width={1000 - shift} height="16" fill={hsl(art.hue, 8, 90)} />
      <rect x={500} y="410" width={840 - shift} height="38" fill={`url(#${id}-lit)`} opacity="0.9" />
      <rect x={1130 + shift / 3} y="500" width="250" height="170" fill="#8a6a48" />
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} x={1136 + shift / 3 + i * 18} y="504" width="6" height="162" fill="#6d5236" opacity="0.8" />
      ))}
      <rect x="120" y="740" width="1000" height="150" fill={`url(#${id}-sky)`} />
      <rect x="120" y="740" width="1000" height="150" fill="#0b1a2a" opacity="0.25" />
      <rect x="298" y="742" width="620" height="60" fill={`url(#${id}-lit)`} opacity="0.35" />
      <rect x="110" y="732" width="1020" height="12" fill="#d6d0c3" />
      <rect x="110" y="888" width="1020" height="10" fill="#bcb5a6" />
      <Tree x={110} y={690} s={1.5} />
      <Tree x={1480} y={700} s={1.3} tone="#27422b" />
      <Tree x={1350} y={690} s={0.9} />
      {[210, 560, 930, 1250].map((x) => (
        <circle key={x} cx={x} cy="924" r="8" fill="#ffd9a0" opacity="0.9" />
      ))}
    </g>
  );
}

function Heritage({ id, art }: Props) {
  const rand = mulberry(art.seed);
  const brick = hsl(art.hue, 38, 42);
  const trim = hsl(art.hue + 20, 14, 88);
  return (
    <g>
      <rect y="690" width={W} height="310" fill="#3a3a3f" />
      <rect y="690" width={W} height="70" fill="#8a867d" />
      <path d="M0 700 H1600" stroke="#6e6a62" strokeWidth="4" />
      <rect x="260" y="280" width="1080" height="410" fill={brick} />
      {Array.from({ length: 20 }, (_, r) => (
        <rect key={r} x="260" y={286 + r * 20} width="1080" height="2" fill="#000" opacity="0.12" />
      ))}
      <path d="M230 282 L800 110 L1370 282Z" fill={hsl(art.hue + 10, 12, 22)} />
      <rect x="1050" y="90" width="70" height="120" fill={brick} />
      <rect x="1040" y="82" width="90" height="14" fill={trim} />
      {[0, 1, 2].map((i) => {
        const x = 330 + i * 330 + rand() * 4;
        return (
          <g key={i}>
            <path d={`M${x} 470 V380 a80 80 0 0 1 160 0 V470Z`} fill="#1a1c22" />
            <path d={`M${x + 8} 470 V382 a72 72 0 0 1 144 0 V470Z`} fill={`url(#${id}-lit)`} />
            <rect x={x + 78} y="310" width="4" height="160" fill="#2a2a2a" />
            <rect x={x - 10} y="470" width="180" height="12" fill={trim} />
          </g>
        );
      })}
      <rect x="260" y="500" width="1080" height="14" fill={trim} />
      <rect x="260" y="514" width="1080" height="8" fill="#222" opacity="0.35" />
      {Array.from({ length: 54 }, (_, i) => (
        <path key={i} d={`M${290 + i * 19} 524 v60 M${290 + i * 19} 548 q9 -14 18 0`} stroke="#14161a" strokeWidth="3" fill="none" />
      ))}
      <rect x="270" y="584" width="1060" height="8" fill="#14161a" />
      <path d="M270 592 H1330" stroke="#14161a" strokeWidth="3" />
      <rect x="720" y="598" width="160" height="92" fill="#1b2a3a" />
      <path d="M730 690 V630 a70 70 0 0 1 140 0 V690Z" fill="#273d56" />
      <path d="M740 690 V632 a60 60 0 0 1 120 0 V690Z" fill={`url(#${id}-lit)`} opacity="0.55" />
      {[0, 1].map((i) => (
        <rect key={i} x={340 + i * 760} y="610" width="150" height="80" fill="#14161a" />
      ))}
      {[0, 1].map((i) => (
        <rect key={i} x={346 + i * 760} y="616" width="138" height="68" fill={`url(#${id}-lit)`} opacity="0.85" />
      ))}
      <g transform="translate(100 700)">
        <rect x="0" y="-250" width="8" height="250" fill="#1e1e22" />
        <circle cx="4" cy="-260" r="14" fill="#ffd9a0" />
        <circle cx="4" cy="-260" r="60" fill={`url(#${id}-glow)`} opacity="0.7" />
      </g>
      <Tree x={1470} y={700} s={1.4} tone="#2d4630" />
      <rect y="760" width={W} height="6" fill="#fff" opacity="0.06" />
    </g>
  );
}

function Terrace({ id, art }: Props) {
  const rand = mulberry(art.seed);
  const hues = [art.hue, art.hue + 140, art.hue + 250];
  return (
    <g>
      <rect y="720" width={W} height="280" fill="#46464c" />
      <rect y="690" width={W} height="50" fill="#9a958a" />
      {hues.map((h, i) => {
        const x = 150 + i * 440;
        const top = 230 + rand() * 40;
        return (
          <g key={i}>
            <rect x={x} y={top} width="420" height={690 - top} fill={hsl(h, 32, i === 1 ? 70 : 58)} />
            <rect x={x - 6} y={top - 18} width="432" height="22" fill={hsl(h, 14, 90)} />
            <rect x={x + 150} y={top - 40} width="120" height="26" fill={hsl(h, 14, 92)} />
            {[0, 1].map((r) => (
              <g key={r}>
                <rect x={x + 54} y={top + 60 + r * 190} width="110" height="130" fill="#1a1c22" />
                <rect x={x + 60} y={top + 66 + r * 190} width="98" height="118" fill={`url(#${id}-lit)`} opacity={0.9 - r * 0.15} />
                <rect x={x + 256} y={top + 60 + r * 190} width="110" height="130" fill="#1a1c22" />
                <rect x={x + 262} y={top + 66 + r * 190} width="98" height="118" fill={`url(#${id}-lit)`} opacity={0.8 - r * 0.1} />
                <rect x={x + 46} y={top + 190 + r * 190} width="128" height="10" fill={hsl(h, 14, 90)} />
              </g>
            ))}
            {Array.from({ length: 12 }, (_, k) => (
              <rect key={k} x={x + 262 + k * 9} y={top + 150} width="3" height="40" fill="#14161a" />
            ))}
            <rect x={x + 176} y="560" width="80" height="130" fill="#1b2a3a" />
            <rect x={x + 182} y="566" width="68" height="124" fill={hsl(h + 180, 30, 28)} />
          </g>
        );
      })}
      <Tree x={90} y={700} s={1.1} />
      <Tree x={1500} y={705} s={1.2} tone="#27422b" />
      <rect x="0" y="800" width={W} height="4" fill="#fff" opacity="0.08" />
    </g>
  );
}

function Tower({ id, art }: Props) {
  const rand = mulberry(art.seed);
  const base = hsl(art.hue, 10, 24);
  const lit = SKY[art.sky].lit;
  return (
    <g>
      <rect y="780" width={W} height="220" fill="#232a33" />
      {[0, 1, 2, 3].map((i) => {
        const w = 150 + rand() * 90;
        const h = 220 + rand() * 260;
        const x = i < 2 ? 40 + i * 190 : 1210 + (i - 2) * 190;
        return (
          <g key={i}>
            <rect x={x} y={780 - h} width={w} height={h} fill={SKY[art.sky].mid2} opacity="0.85" />
            <Windows id={id} x={x} y={780 - h} w={w} h={h} cols={4} rows={Math.floor(h / 40)} gap={8} lit={lit} seed={art.seed + i} />
          </g>
        );
      })}
      <rect x="520" y="70" width="560" height="720" fill={base} />
      <rect x="500" y="70" width="20" height="720" fill={hsl(art.hue, 8, 34)} />
      <rect x="1080" y="70" width="14" height="720" fill={hsl(art.hue, 8, 14)} />
      <Windows id={id} x={540} y={100} w={520} h={560} cols={7} rows={13} gap={7} lit={lit} seed={art.seed * 3} />
      <rect x="560" y="120" width="480" height="26" fill="#ffffff" opacity="0.06" />
      <rect x="500" y="56" width="600" height="20" fill={hsl(art.hue, 8, 42)} />
      <rect x="560" y="660" width="440" height="130" fill="#10141a" />
      <rect x="580" y="676" width="400" height="104" fill={`url(#${id}-lit)`} opacity="0.85" />
      <rect x="520" y="650" width="560" height="12" fill={hsl(art.hue, 8, 46)} />
      <rect x="630" y="790" width="340" height="14" fill="#d9d2c4" />
      {[640, 740, 840, 940].map((x) => (
        <circle key={x} cx={x} cy="660" r="5" fill="#ffd9a0" />
      ))}
      <Tree x={420} y={790} s={1.3} />
      <Tree x={1170} y={795} s={1.1} tone="#27422b" />
    </g>
  );
}

function Waterfront({ id, art }: Props) {
  const rand = mulberry(art.seed);
  const stone = hsl(art.hue, 8, 74);
  return (
    <g>
      <rect y="470" width={W} height="530" fill={`url(#${id}-water)`} />
      <path d={`M0 480 Q400 430 800 470 T1600 450 V500 H0Z`} fill={SKY[art.sky].far} opacity="0.6" />
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} x={rand() * 1500} y={520 + i * 32} width={80 + rand() * 260} height="3" rx="1.5" fill="#fff" opacity={0.2 + rand() * 0.2} />
      ))}
      <path d="M0 560 Q500 520 780 640 L860 1000 H0Z" fill="#33432f" />
      <path d="M0 640 Q420 600 700 700 L760 1000 H0Z" fill="#3d5237" />
      <rect x="60" y="500" width="720" height="26" fill="#cfc9bb" />
      <rect x="90" y="400" width="560" height="104" fill="#22252b" />
      <rect x="80" y="388" width="580" height="14" fill={stone} />
      <rect x="120" y="526" width="620" height="130" fill="#14161b" />
      <rect x="128" y="532" width="604" height="118" fill={`url(#${id}-lit)`} />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={128 + i * 100} y="532" width="4" height="118" fill="#1b1d22" />
      ))}
      <rect x="60" y="656" width="760" height="32" fill={stone} />
      <path d="M820 656 L1120 720 L1560 722" stroke="#7b6a52" strokeWidth="14" fill="none" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={900 + i * 70} y={700 + i * 3} width="8" height="44" fill="#4d4234" />
      ))}
      <path d="M1180 820 q130 40 300 0 l-30 50 q-110 22 -240 0Z" fill="#f2efe8" />
      <rect x="1328" y="680" width="4" height="146" fill="#d9d2c4" />
      <path d="M1332 684 L1332 806 L1420 806Z" fill="#fff" opacity="0.85" />
      <Tree x={70} y={470} s={1.1} tone="#294230" />
      <Tree x={720} y={640} s={0.8} />
    </g>
  );
}

export function Exterior({ id, art }: Props) {
  const body =
    art.style === "modern" ? <Modern id={id} art={art} /> : art.style === "heritage" ? <Heritage id={id} art={art} /> : art.style === "terrace" ? <Terrace id={id} art={art} /> : art.style === "tower" ? <Tower id={id} art={art} /> : <Waterfront id={id} art={art} />;
  const skyHeight = art.style === "waterfront" ? 520 : art.style === "tower" ? 800 : 700;
  return (
    <g>
      <SkyDefs id={id} tone={art.sky} />
      <Sky id={id} tone={art.sky} h={skyHeight} />
      {body}
      <Finish id={id} />
      <rect width={W} height={H} fill="none" />
    </g>
  );
}
