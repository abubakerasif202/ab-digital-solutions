import type { ReactNode } from "react";
import type { ArtForm } from "../types";

/** Paint handles for one render: url() references into the shared defs. */
export interface Paint { m: string; d: string; a: string; h: string; glass: string; grille: string; glow: string; orb: string; c1: string; c2: string; light: string; dark: string }

const rows = (n: number) => Array.from({ length: n }, (_, i) => i);

function headphones(p: Paint): ReactNode {
  return (
    <g>
      <path d="M112 236 C98 78 302 78 288 236" fill="none" stroke={p.d} strokeWidth="26" strokeLinecap="round" />
      <path d="M112 236 C98 78 302 78 288 236" fill="none" stroke={p.m} strokeWidth="16" strokeLinecap="round" />
      <path d="M130 200 C132 112 268 112 270 200" fill="none" stroke={p.a} strokeWidth="9" strokeLinecap="round" opacity=".85" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? "translate(0 0)" : ""}>
          <rect x={i ? 262 : 70} y="206" width="68" height="116" rx="34" fill={p.d} />
          <rect x={i ? 258 : 66} y="198" width="68" height="116" rx="34" fill={p.m} />
          <circle cx={i ? 292 : 100} cy="256" r="22" fill={p.d} />
          <circle cx={i ? 292 : 100} cy="256" r="14" fill={p.a} />
          <rect x={i ? 258 : 66} y="198" width="68" height="116" rx="34" fill={p.h} />
        </g>
      ))}
    </g>
  );
}

function speaker(p: Paint): ReactNode {
  return (
    <g>
      <ellipse cx="200" cy="334" rx="92" ry="12" fill={p.d} />
      <rect x="150" y="316" width="100" height="18" rx="9" fill={p.a} />
      <circle cx="200" cy="190" r="128" fill={p.m} />
      <circle cx="200" cy="190" r="128" fill={p.grille} />
      <ellipse cx="200" cy="190" rx="128" ry="22" fill={p.a} opacity=".92" />
      <ellipse cx="200" cy="190" rx="128" ry="22" fill="none" stroke={p.light} strokeWidth="1.5" opacity=".5" />
      <circle cx="200" cy="190" r="128" fill={p.h} />
      <circle cx="200" cy="82" r="9" fill={p.d} />
    </g>
  );
}

function earbuds(p: Paint): ReactNode {
  const bud = (x: number, rot: number) => (
    <g transform={`rotate(${rot} ${x} 150)`}>
      <rect x={x - 22} y="62" width="44" height="120" rx="22" fill={p.m} />
      <ellipse cx={x} cy="176" rx="30" ry="26" fill={p.d} />
      <ellipse cx={x} cy="170" rx="28" ry="24" fill={p.m} />
      <circle cx={x} cy="172" r="9" fill={p.a} />
      <rect x={x - 22} y="62" width="44" height="120" rx="22" fill={p.h} />
    </g>
  );
  return (
    <g>
      {bud(130, -10)}
      {bud(270, 10)}
      <rect x="86" y="236" width="228" height="108" rx="46" fill={p.d} />
      <rect x="86" y="222" width="228" height="108" rx="46" fill={p.m} />
      <path d="M92 262 H308" stroke={p.d} strokeWidth="3" opacity=".6" />
      <circle cx="200" cy="296" r="8" fill={p.a} />
      <rect x="86" y="222" width="228" height="108" rx="46" fill={p.h} />
    </g>
  );
}

function watch(p: Paint): ReactNode {
  return (
    <g>
      <path d="M156 20 H244 L254 120 H146 Z" fill={p.a} />
      <path d="M146 280 H254 L244 380 H156 Z" fill={p.a} />
      {rows(5).map((i) => <circle key={i} cx="200" cy={310 + i * 14} r="3.2" fill={p.d} />)}
      <circle cx="200" cy="200" r="104" fill={p.d} />
      <circle cx="200" cy="198" r="100" fill={p.m} />
      <rect x="296" y="178" width="18" height="40" rx="7" fill={p.m} />
      <circle cx="200" cy="198" r="82" fill="#0a0a0c" />
      <circle cx="200" cy="198" r="82" fill={p.glass} />
      {rows(12).map((i) => <rect key={i} x="198" y="122" width="4" height={i % 3 === 0 ? 14 : 7} fill={p.light} transform={`rotate(${i * 30} 200 198)`} opacity=".85" />)}
      <line x1="200" y1="198" x2="200" y2="148" stroke={p.light} strokeWidth="5" strokeLinecap="round" />
      <line x1="200" y1="198" x2="236" y2="214" stroke={p.light} strokeWidth="4" strokeLinecap="round" />
      <circle cx="200" cy="198" r="6" fill={p.c2} />
      <circle cx="200" cy="198" r="100" fill={p.h} />
    </g>
  );
}

function band(p: Paint): ReactNode {
  return (
    <g>
      <ellipse cx="200" cy="216" rx="124" ry="132" fill="none" stroke={p.d} strokeWidth="46" />
      <ellipse cx="200" cy="212" rx="124" ry="132" fill="none" stroke={p.a} strokeWidth="42" />
      <ellipse cx="200" cy="212" rx="124" ry="132" fill="none" stroke={p.h} strokeWidth="42" />
      <rect x="146" y="58" width="108" height="64" rx="30" fill={p.d} />
      <rect x="146" y="52" width="108" height="64" rx="30" fill={p.m} />
      <circle cx="200" cy="84" r="10" fill={p.c2} />
      <rect x="146" y="52" width="108" height="64" rx="30" fill={p.h} />
    </g>
  );
}

function keyboard(p: Paint): ReactNode {
  return (
    <g>
      <path d="M40 196 L90 130 H350 L372 196 V270 Q372 292 350 292 H62 Q40 292 40 270 Z" fill={p.d} />
      <path d="M40 188 L92 122 H348 L370 188 V258 Q370 280 348 280 H62 Q40 280 40 258 Z" fill={p.m} />
      <path d="M66 190 L102 146 H340 L354 190 V254 H66 Z" fill={p.dark} opacity=".55" />
      {rows(4).map((r) => rows(12 - (r === 3 ? 4 : 0)).map((c) => {
        const x = 78 + c * 22.4 + r * 3 - (r === 3 ? -50 : 0);
        const y = 156 + r * 22;
        const accent = (r === 0 && c === 11) || (r === 3 && c === 3);
        return <rect key={`${r}-${c}`} x={x} y={y} width={r === 3 ? 82 : 19} height="17" rx="4" fill={accent ? p.a : p.light} opacity={accent ? 1 : 0.88} />;
      }))}
      <path d="M40 188 L92 122 H348 L370 188 V258 Q370 280 348 280 H62 Q40 280 40 258 Z" fill={p.h} />
    </g>
  );
}

function lamp(p: Paint): ReactNode {
  return (
    <g>
      <ellipse cx="136" cy="336" rx="84" ry="14" fill={p.d} />
      <rect x="62" y="318" width="148" height="20" rx="10" fill={p.m} />
      <path d="M136 318 L196 150" stroke={p.d} strokeWidth="14" strokeLinecap="round" />
      <path d="M136 318 L196 150" stroke={p.m} strokeWidth="9" strokeLinecap="round" />
      <path d="M196 150 L290 100" stroke={p.m} strokeWidth="9" strokeLinecap="round" />
      <circle cx="196" cy="150" r="10" fill={p.a} />
      <circle cx="136" cy="318" r="8" fill={p.a} />
      <path d="M264 72 L352 118 Q362 136 344 144 L292 150 Q268 150 262 130 Z" fill={p.m} transform="rotate(8 300 110)" />
      <ellipse cx="322" cy="150" rx="38" ry="9" fill="#fff4d6" opacity=".95" transform="rotate(8 322 150)" />
      <path d="M296 156 L360 336 H250 Z" fill="#ffe9b0" opacity=".12" />
    </g>
  );
}

function charger(p: Paint): ReactNode {
  return (
    <g>
      <ellipse cx="200" cy="338" rx="130" ry="13" fill={p.d} />
      <rect x="64" y="300" width="272" height="34" rx="17" fill={p.m} />
      <rect x="64" y="300" width="272" height="34" rx="17" fill={p.h} />
      <path d="M118 306 L142 94 Q144 80 160 80 H252 Q268 80 270 94 L288 306 Z" fill={p.d} />
      <path d="M126 300 L148 98 Q150 88 162 88 H250 Q262 88 264 98 L282 300 Z" fill="#0b0b0e" />
      <rect x="150" y="104" width="100" height="180" rx="14" fill={p.glass} opacity=".9" />
      <circle cx="200" cy="180" r="18" fill="none" stroke={p.c2} strokeWidth="3" />
      <path d="M186 180 H214 M200 166 V194" stroke={p.light} strokeWidth="3" strokeLinecap="round" />
      <rect x="130" y="276" width="140" height="14" rx="7" fill={p.a} />
    </g>
  );
}

function tower(p: Paint): ReactNode {
  return (
    <g>
      <ellipse cx="200" cy="350" rx="94" ry="12" fill={p.d} />
      <rect x="110" y="40" width="180" height="310" rx="54" fill={p.d} />
      <rect x="106" y="34" width="180" height="310" rx="54" fill={p.m} />
      {rows(14).map((i) => <rect key={i} x="132" y={110 + i * 14} width="128" height="5" rx="2.5" fill={p.dark} opacity=".7" />)}
      <ellipse cx="196" cy="62" rx="62" ry="12" fill={p.a} />
      <circle cx="196" cy="62" r="5" fill={p.light} />
      <rect x="170" y="300" width="52" height="10" rx="5" fill={p.c2} opacity=".9" />
      <rect x="106" y="34" width="180" height="310" rx="54" fill={p.h} />
    </g>
  );
}

function bag(p: Paint): ReactNode {
  return (
    <g>
      <ellipse cx="200" cy="354" rx="150" ry="13" fill={p.d} />
      <path d="M118 150 C118 54 282 54 282 150" fill="none" stroke={p.a} strokeWidth="16" strokeLinecap="round" />
      <path d="M118 150 C118 54 282 54 282 150" fill="none" stroke={p.h} strokeWidth="16" strokeLinecap="round" />
      <path d="M62 148 Q62 130 82 128 H318 Q338 130 338 148 L350 322 Q350 350 322 350 H78 Q50 350 50 322 Z" fill={p.m} />
      <path d="M62 148 Q62 130 82 128 H318 Q338 130 338 148 L342 196 H58 Z" fill={p.dark} opacity=".25" />
      <rect x="52" y="196" width="296" height="22" fill={p.a} />
      <rect x="86" y="238" width="228" height="86" rx="12" fill={p.d} opacity=".45" />
      <rect x="182" y="190" width="36" height="42" rx="6" fill={p.light} />
      <rect x="190" y="200" width="20" height="22" rx="3" fill={p.d} />
      <path d="M62 148 Q62 130 82 128 H318 Q338 130 338 148 L350 322 Q350 350 322 350 H78 Q50 350 50 322 Z" fill={p.h} />
    </g>
  );
}

function carafe(p: Paint): ReactNode {
  return (
    <g>
      <ellipse cx="200" cy="352" rx="100" ry="12" fill={p.d} />
      <path d="M170 50 H230 L226 130 C300 160 322 230 312 300 Q306 352 250 352 H150 Q94 352 88 300 C78 230 100 160 174 130 Z" fill={p.m} />
      <path d="M92 270 C130 296 270 296 308 270 L312 300 Q306 352 250 352 H150 Q94 352 88 300 Z" fill={p.a} opacity=".9" />
      <path d="M96 252 q8 40 16 20 q8 44 22 16 q8 30 20 8" fill="none" stroke={p.light} strokeWidth="3" opacity=".5" />
      <rect x="164" y="40" width="72" height="16" rx="8" fill={p.a} />
      <path d="M170 50 H230 L226 130 C300 160 322 230 312 300 Q306 352 250 352 H150 Q94 352 88 300 C78 230 100 160 174 130 Z" fill={p.h} />
    </g>
  );
}

function orb(p: Paint): ReactNode {
  return (
    <g>
      <ellipse cx="200" cy="350" rx="96" ry="12" fill={p.d} />
      <circle cx="200" cy="200" r="150" fill={p.glow} opacity=".5" />
      <path d="M150 340 H250 L240 296 H160 Z" fill={p.m} />
      <rect x="140" y="332" width="120" height="16" rx="8" fill={p.a} />
      <circle cx="200" cy="190" r="108" fill={p.orb} />
      <circle cx="200" cy="190" r="108" fill={p.glass} opacity=".35" />
      <circle cx="200" cy="190" r="108" fill="none" stroke={p.light} strokeWidth="2" opacity=".6" />
      <ellipse cx="160" cy="132" rx="30" ry="16" fill="#fff" opacity=".55" transform="rotate(-30 160 132)" />
    </g>
  );
}

function wallet(p: Paint): ReactNode {
  return (
    <g>
      <ellipse cx="200" cy="348" rx="130" ry="12" fill={p.d} />
      <rect x="120" y="42" width="168" height="240" rx="12" fill={p.light} />
      <rect x="132" y="56" width="140" height="22" rx="4" fill={p.dark} opacity=".25" />
      <rect x="60" y="82" width="280" height="262" rx="30" fill={p.d} />
      <rect x="60" y="74" width="280" height="262" rx="30" fill={p.m} />
      <rect x="74" y="88" width="252" height="234" rx="22" fill="none" stroke={p.light} strokeWidth="2" strokeDasharray="7 6" opacity=".55" />
      <path d="M60 170 H340" stroke={p.dark} strokeWidth="2" opacity=".5" />
      <rect x="168" y="196" width="64" height="64" rx="32" fill={p.a} />
      <circle cx="200" cy="228" r="14" fill="none" stroke={p.light} strokeWidth="3" />
      <rect x="60" y="74" width="280" height="262" rx="30" fill={p.h} />
    </g>
  );
}

export const FORMS: Record<ArtForm, (p: Paint) => ReactNode> = {
  headphones, speaker, earbuds, watch, band, keyboard, lamp, charger, tower, bag, carafe, orb, wallet,
};
