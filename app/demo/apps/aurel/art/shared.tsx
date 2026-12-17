import type { OutlookKind, SkyTone } from "../types";

export const W = 1600;
export const H = 1000;

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hsl = (h: number, s: number, l: number) => `hsl(${((h % 360) + 360) % 360} ${s}% ${l}%)`;

export interface SkyPalette {
  top: string;
  mid: string;
  horizon: string;
  glow: string;
  far: string;
  mid2: string;
  water: string;
  lit: boolean;
}

export const SKY: Record<SkyTone, SkyPalette> = {
  dusk: { top: "#2a2b57", mid: "#8b5a7c", horizon: "#f2a66f", glow: "#ffd7a4", far: "#3a3358", mid2: "#554567", water: "#6c5a86", lit: true },
  dawn: { top: "#6f8db4", mid: "#e5b7a3", horizon: "#f8e2ba", glow: "#fff1cf", far: "#7d88a6", mid2: "#a2a2b4", water: "#9fb3c9", lit: true },
  day: { top: "#78afdb", mid: "#b9d7ea", horizon: "#eef2e8", glow: "#ffffff", far: "#8fa8bd", mid2: "#a7bfcf", water: "#6fa0c0", lit: false },
  night: { top: "#0a1124", mid: "#1c2646", horizon: "#4b4b70", glow: "#8b8fb8", far: "#161d38", mid2: "#232c52", water: "#1a2646", lit: true },
};

/** Gradients shared by every scene; ids are prefixed so several scenes can share a page. */
export function SkyDefs({ id, tone }: { id: string; tone: SkyTone }) {
  const p = SKY[tone];
  return (
    <defs>
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.top} />
        <stop offset="0.55" stopColor={p.mid} />
        <stop offset="1" stopColor={p.horizon} />
      </linearGradient>
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={p.glow} stopOpacity="0.95" />
        <stop offset="1" stopColor={p.glow} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-lit`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffe3ad" />
        <stop offset="1" stopColor="#f0a45a" />
      </linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0.14" />
      </linearGradient>
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.42" />
      </linearGradient>
      <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.horizon} />
        <stop offset="0.35" stopColor={p.water} />
        <stop offset="1" stopColor={p.far} />
      </linearGradient>
    </defs>
  );
}

export function Sky({ id, tone, h = 760 }: { id: string; tone: SkyTone; h?: number }) {
  const stars = tone === "night" ? Array.from({ length: 46 }, (_, i) => ({ x: (i * 197) % W, y: (i * 89) % 380, r: 1 + (i % 3) * 0.6 })) : [];
  return (
    <g>
      <rect width={W} height={h} fill={`url(#${id}-sky)`} />
      {stars.map((s) => (
        <circle key={`${s.x}-${s.y}`} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity="0.7" />
      ))}
      <circle cx={tone === "dawn" ? 1180 : 360} cy={h - 130} r={300} fill={`url(#${id}-glow)`} opacity={tone === "day" ? 0.5 : 0.9} />
      {tone === "night" ? <circle cx={1240} cy={190} r={46} fill="#e8ebff" opacity="0.92" /> : null}
      <g opacity="0.18" fill="#fff">
        <ellipse cx="420" cy="190" rx="260" ry="12" />
        <ellipse cx="1040" cy="260" rx="340" ry="10" />
        <ellipse cx="760" cy="120" rx="200" ry="8" />
      </g>
    </g>
  );
}

interface OutlookProps {
  id: string;
  clip: string;
  tone: SkyTone;
  kind: OutlookKind;
  x: number;
  y: number;
  w: number;
  h: number;
  seed: number;
}

/** A view out of a window or off a balcony, drawn inside the given rectangle. */
export function Outlook({ id, clip, tone, kind, x, y, w, h, seed }: OutlookProps) {
  const p = SKY[tone];
  const rand = mulberry(seed * 13 + 5);
  const horizon = y + h * 0.62;
  const buildings = kind === "city" ? Array.from({ length: 14 }, (_, i) => ({ x: x + (i * w) / 13 - 20, w: w / 16 + rand() * 40, h: 30 + rand() * h * 0.38 })) : [];
  const trees = kind === "garden" ? Array.from({ length: 9 }, (_, i) => ({ x: x + (i * w) / 8, r: 40 + rand() * 50 })) : [];
  return (
    <g>
      <clipPath id={clip}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-sky)`} />
        <circle cx={x + w * 0.7} cy={horizon - 20} r={h * 0.5} fill={`url(#${id}-glow)`} opacity="0.8" />
        {kind === "harbour" || kind === "ocean" ? (
          <g>
            <path d={`M${x} ${horizon - 10} q${w * 0.2} -26 ${w * 0.4} -6 t${w * 0.4} -8 t${w * 0.3} 6 V${horizon + 6} H${x}Z`} fill={p.far} opacity={kind === "harbour" ? 0.9 : 0.25} />
            <rect x={x} y={horizon} width={w} height={y + h - horizon} fill={`url(#${id}-water)`} />
            {Array.from({ length: 7 }, (_, i) => (
              <rect key={i} x={x + w * (0.1 + i * 0.12)} y={horizon + 10 + i * (h * 0.04)} width={w * (0.08 + (i % 3) * 0.03)} height="3" rx="1.5" fill="#fff" opacity="0.28" />
            ))}
            {kind === "harbour" ? <path d={`M${x + w * 0.55} ${horizon} q${w * 0.1} -${h * 0.18} ${w * 0.2} 0`} stroke={p.far} strokeWidth="5" fill="none" opacity="0.8" /> : null}
          </g>
        ) : null}
        {kind === "city" ? (
          <g>
            <rect x={x} y={horizon} width={w} height={y + h - horizon} fill={p.far} />
            {buildings.map((b, i) => (
              <g key={i}>
                <rect x={b.x} y={horizon - b.h} width={b.w} height={b.h + 4} fill={p.mid2} opacity={0.85} />
                {p.lit && b.h > 60
                  ? Array.from({ length: Math.floor(b.h / 22) }, (_, r) => (r % 2 === 0 ? <rect key={r} x={b.x + 6} y={horizon - b.h + 8 + r * 18} width={Math.max(6, b.w - 14)} height="4" fill="#ffd9a0" opacity="0.7" /> : null))
                  : null}
              </g>
            ))}
          </g>
        ) : null}
        {kind === "garden" ? (
          <g>
            <rect x={x} y={horizon} width={w} height={y + h - horizon} fill="#3f5b3c" />
            {trees.map((t, i) => (
              <g key={i}>
                <circle cx={t.x} cy={horizon - t.r * 0.5} r={t.r} fill={i % 2 ? "#32502f" : "#41643d"} />
                <circle cx={t.x + t.r * 0.35} cy={horizon - t.r * 0.9} r={t.r * 0.6} fill="#58804f" opacity="0.7" />
              </g>
            ))}
          </g>
        ) : null}
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-glass)`} />
      </g>
    </g>
  );
}

export function Tree({ x, y, s = 1, tone = "#2f4a31", light = "#4b6f48" }: { x: number; y: number; s?: number; tone?: string; light?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-5" y="-30" width="10" height="60" fill="#2b2420" />
      <circle cx="0" cy="-70" r="62" fill={tone} />
      <circle cx="-34" cy="-40" r="44" fill={tone} />
      <circle cx="38" cy="-46" r="46" fill={tone} />
      <circle cx="10" cy="-96" r="34" fill={light} opacity="0.65" />
    </g>
  );
}

/** Foreground shade used by every scene. */
export function Finish({ id }: { id: string }) {
  return <rect y={H * 0.55} width={W} height={H * 0.45} fill={`url(#${id}-shade)`} />;
}
