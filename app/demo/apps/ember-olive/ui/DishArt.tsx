import { useId } from "react";
import { EMBER_DISH_PHOTOS } from "../media";
import type { ArtKind } from "../types";

interface Props {
  kind: ArtKind;
  /** The dish id selects the dish photograph (or colour variation on queued items). */
  id?: string;
  alt?: string;
  priority?: boolean;
  className?: string;
}

const BG: Record<ArtKind, [string, string]> = {
  bread: ["#5B3A22", "#2B1B10"],
  soft: ["#33402A", "#1B2314"],
  prawns: ["#3A2420", "#1D1210"],
  meat: ["#2E2A25", "#16130F"],
  fish: ["#1F3340", "#101C25"],
  chicken: ["#4A3320", "#241810"],
  pasta: ["#3C2B1C", "#1C140D"],
  risotto: ["#2C3320", "#161A10"],
  greens: ["#2F3B26", "#161E12"],
  cake: ["#4B3623", "#241A11"],
  pot: ["#33231C", "#170F0B"],
  fruit: ["#4A2D22", "#22140F"],
  wine: ["#2A1B22", "#130C10"],
  can: ["#223027", "#101813"],
  soda: ["#1F3A33", "#0F1D1A"],
  cocktail: ["#2B221A", "#120E0A"],
};

function Plate({ r = 66, fill = "#F7F0E1" }: { r?: number; fill?: string }) {
  return (
    <g>
      <ellipse cx="120" cy="108" rx={r + 6} ry={r * 0.36} fill="rgba(0,0,0,0.35)" />
      <ellipse cx="120" cy="96" rx={r + 4} ry={r * 0.52} fill={fill} />
      <ellipse cx="120" cy="96" rx={r - 12} ry={r * 0.4} fill="rgba(0,0,0,0.06)" stroke="rgba(0,0,0,0.08)" />
    </g>
  );
}

function Art({ kind, id }: { kind: ArtKind; id: string }) {
  const white = id.includes("semillon");
  switch (kind) {
    case "bread":
      return (
        <g>
          <rect x="34" y="62" width="172" height="62" rx="10" fill="#8A5A34" />
          <rect x="34" y="62" width="172" height="10" rx="5" fill="#A5703F" />
          {[56, 104, 152].map((x, i) => (
            <g key={x} transform={`rotate(${i * 5 - 5} ${x + 20} 90)`}>
              <path d={`M${x} 98 q4 -34 22 -34 q20 0 24 34 z`} fill="#D9A25B" />
              <path d={`M${x + 4} 98 q4 -26 18 -26 q16 0 20 26 z`} fill="#F1D7A4" />
              <circle cx={x + 14} cy={86} r="2" fill="#C98C46" />
              <circle cx={x + 26} cy={90} r="1.6" fill="#C98C46" />
            </g>
          ))}
          <ellipse cx="170" cy="112" rx="22" ry="8" fill="#FBF3E2" />
          <path d="M156 111 q14 -6 28 0" stroke="#E7A93B" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case "soft":
      return (
        <g>
          <Plate />
          <ellipse cx="120" cy="90" rx="32" ry="20" fill="#FFFDF6" />
          <path d="M96 86 q24 -18 48 0" stroke="#EFE7D3" strokeWidth="2" fill="none" />
          {[[86, 100], [150, 102], [104, 108]].map(([x, y]) => (
            <g key={x}>
              <path d={`M${x} ${y} q8 -14 16 0 q-8 8 -16 0z`} fill="#F08A3C" />
              <path d={`M${x + 2} ${y - 1} q6 -8 12 0`} stroke="#C9602A" strokeWidth="1.5" fill="none" />
            </g>
          ))}
          {[[110, 78], [128, 76], [136, 88], [102, 94], [122, 96]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.2" fill="#8DAA45" />
          ))}
        </g>
      );
    case "prawns":
      return (
        <g>
          <Plate fill="#26211D" />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${72 + i * 28} ${74 + (i % 2) * 14}) rotate(${-20 + i * 16})`}>
              <path d="M0 20 q4 -24 28 -22 q14 2 12 14 q-2 10 -14 8 q-8 -2 -12 6 q-6 8 -14 -6z" fill="#E4623A" />
              <path d="M8 14 q10 -8 22 -6" stroke="#F6A07C" strokeWidth="2" fill="none" />
              <path d="M38 8 l10 -6 M38 12 l12 0" stroke="#E4623A" strokeWidth="1.6" />
            </g>
          ))}
          <path d="M150 112 q12 -22 28 -8 q-10 18 -28 8z" fill="#F4D84A" />
          <circle cx="176" cy="104" r="3" fill="#C73A1B" />
          <circle cx="86" cy="116" r="2.5" fill="#C73A1B" opacity="0.8" />
        </g>
      );
    case "meat":
      return (
        <g>
          <Plate fill="#2B2926" />
          <path d="M64 92 q4 -30 52 -30 q56 0 64 28 q4 26 -42 30 q-70 4 -74 -28z" fill="#7B3524" />
          <path d="M72 90 q4 -22 46 -22 q50 0 56 22 q2 18 -38 22 q-62 3 -64 -22z" fill="#9C4630" />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${86 + i * 22} 74 l-12 34`} stroke="#3B1710" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
          ))}
          <ellipse cx="170" cy="112" rx="14" ry="6" fill="#F3D98B" />
          <path d="M62 112 q10 -14 22 -2 q-8 10 -22 2z" fill="#6F9444" />
        </g>
      );
    case "fish":
      return (
        <g>
          <ellipse cx="120" cy="104" rx="92" ry="34" fill="#E9E4D6" />
          <path d="M44 98 q40 -44 100 -26 l36 -14 q-6 18 -2 30 q4 12 2 24 l-36 -12 q-60 14 -100 -2z" fill="#C9D3D3" />
          <path d="M52 98 q38 -34 90 -20 q-50 22 -90 20z" fill="#E7EEEC" />
          <circle cx="62" cy="94" r="3" fill="#1F2E33" />
          <path d="M86 84 q14 20 6 38 M104 80 q14 22 8 40 M122 78 q12 22 6 40" stroke="#A8B6B6" strokeWidth="2" fill="none" />
          <circle cx="186" cy="118" r="12" fill="#F3DA5B" /><circle cx="186" cy="118" r="8" fill="#FBEC9A" />
          <path d="M40 124 q10 -16 22 -4 M52 128 q8 -14 20 -6" stroke="#7CA355" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case "chicken":
      return (
        <g>
          <Plate fill="#F1E8D4" />
          <path d="M70 100 q-6 -34 40 -38 q50 -4 62 26 q6 22 -38 28 q-58 6 -64 -16z" fill="#C0762F" />
          <path d="M80 98 q-2 -22 34 -26 q40 -2 48 20 q4 14 -30 20 q-48 4 -52 -14z" fill="#DB9441" />
          <circle cx="104" cy="82" r="3" fill="#8C4A18" /><circle cx="138" cy="86" r="3" fill="#8C4A18" /><circle cx="122" cy="98" r="3" fill="#8C4A18" />
          <path d="M60 112 q40 12 100 4" stroke="#FFFDF4" strokeWidth="9" fill="none" strokeLinecap="round" opacity="0.9" />
          <path d="M150 74 q16 -6 24 8 q-14 10 -24 -8z" fill="#D14A2A" />
        </g>
      );
    case "pasta":
      return (
        <g>
          <ellipse cx="120" cy="112" rx="78" ry="26" fill="rgba(0,0,0,0.35)" />
          <ellipse cx="120" cy="100" rx="76" ry="38" fill="#F6EFDF" />
          <ellipse cx="120" cy="96" rx="58" ry="28" fill="#EFE3C8" />
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx="120" cy={94 - i * 2} rx={46 - i * 6} ry={22 - i * 3.5} fill="none" stroke={i % 2 ? "#E8B94C" : "#F2CE6C"} strokeWidth="6" />
          ))}
          <circle cx="120" cy="86" r="14" fill="#C3452A" />
          <circle cx="116" cy="82" r="5" fill="#D9603F" />
          <path d="M126 76 q10 -10 18 -2 q-8 10 -18 2z" fill="#5E8A3C" />
          <circle cx="96" cy="100" r="2" fill="#7B2B1B" /><circle cx="148" cy="96" r="2" fill="#7B2B1B" />
        </g>
      );
    case "risotto":
      return (
        <g>
          <ellipse cx="120" cy="112" rx="78" ry="26" fill="rgba(0,0,0,0.35)" />
          <ellipse cx="120" cy="100" rx="76" ry="38" fill="#F6EFDF" />
          <ellipse cx="120" cy="96" rx="56" ry="26" fill="#EBD9A8" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i / 8) * Math.PI * 2;
            return <ellipse key={i} cx={120 + Math.cos(a) * 32} cy={96 + Math.sin(a) * 14} rx="9" ry="5" fill="#8A6244" transform={`rotate(${i * 20} ${120 + Math.cos(a) * 32} ${96 + Math.sin(a) * 14})`} />;
          })}
          <ellipse cx="120" cy="92" rx="12" ry="7" fill="#A87A56" />
          <path d="M112 86 l4 -10 M122 84 l6 -10" stroke="#5E8A3C" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="146" cy="100" r="2" fill="#F9F4E4" /><circle cx="96" cy="102" r="2" fill="#F9F4E4" />
        </g>
      );
    case "greens":
      return (
        <g>
          <Plate fill="#EDE5D0" />
          <path d="M70 100 q8 -26 36 -20 q-4 24 -36 20z" fill="#6B9B3F" />
          <path d="M100 96 q4 -34 36 -26 q0 26 -36 26z" fill="#8DB84F" />
          <path d="M130 100 q14 -26 40 -12 q-10 22 -40 12z" fill="#527F2F" />
          <path d="M88 108 q20 -10 50 0" stroke="#3E6324" strokeWidth="2" fill="none" />
          <path d="M70 112 q50 12 100 -2" stroke="#E7D6B0" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.9" />
          <circle cx="118" cy="82" r="4" fill="#B3243B" /><circle cx="150" cy="96" r="3.5" fill="#B3243B" />
        </g>
      );
    case "cake":
      return (
        <g>
          <Plate fill="#F4ECDA" />
          <path d="M78 104 l40 -40 q22 -6 40 14 l-12 34 q-30 12 -68 -8z" fill="#D8963D" />
          <path d="M118 64 q22 -6 40 14 l-4 10 q-20 -20 -36 -14z" fill="#F0C46E" />
          <path d="M82 102 q30 14 62 4" stroke="#A8691F" strokeWidth="3" fill="none" />
          <ellipse cx="170" cy="104" rx="15" ry="8" fill="#FFF9EA" />
          <path d="M98 74 q8 -8 16 0 q-8 8 -16 0z" fill="#E86A2C" />
          <path d="M60 114 q20 6 40 -2" stroke="#B4491F" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
        </g>
      );
    case "pot":
      return (
        <g>
          <ellipse cx="120" cy="116" rx="52" ry="12" fill="rgba(0,0,0,0.35)" />
          <path d="M76 70 h88 l-8 44 q-36 12 -72 0z" fill="#EDE3CF" />
          <ellipse cx="120" cy="70" rx="44" ry="11" fill="#3A1E14" />
          <ellipse cx="120" cy="68" rx="38" ry="8" fill="#5A3022" />
          {[[100, 66], [118, 70], [136, 66], [126, 62]].map(([x, y], i) => (
            <rect key={i} x={x} y={y} width="3" height="3" fill="#FFFFFF" opacity="0.9" />
          ))}
          <rect x="164" y="76" width="44" height="6" rx="3" fill="#BBA27A" transform="rotate(24 164 76)" />
          <path d="M70 100 q-24 -10 -24 12" stroke="#D8B063" strokeWidth="3" fill="none" />
        </g>
      );
    case "fruit":
      return (
        <g>
          <Plate fill="#F2EAD6" />
          <circle cx="94" cy="92" r="22" fill="#F29A52" />
          <path d="M94 70 q-6 22 0 44" stroke="#D9722E" strokeWidth="2" fill="none" />
          <circle cx="132" cy="96" r="20" fill="#F7B467" />
          <path d="M132 76 q-6 20 0 40" stroke="#D9722E" strokeWidth="2" fill="none" />
          <circle cx="116" cy="74" r="16" fill="#FFF8E6" />
          <path d="M104 72 q12 -10 24 0" stroke="#EADBB6" strokeWidth="2.5" fill="none" />
          <circle cx="160" cy="100" r="7" fill="#C23A4E" /><circle cx="68" cy="102" r="6" fill="#C23A4E" />
          <circle cx="146" cy="78" r="3" fill="#E7B63C" />
        </g>
      );
    case "wine":
      return (
        <g>
          <ellipse cx="120" cy="150" rx="34" ry="7" fill="rgba(0,0,0,0.4)" />
          <path d="M92 30 h56 q4 46 -28 62 q-32 -16 -28 -62z" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
          <path d="M96 56 h48 q-2 28 -24 36 q-22 -8 -24 -36z" fill={white ? "#E9D88A" : "#7C1E36"} />
          <path d="M96 56 q24 6 48 0" stroke={white ? "#FBF1B8" : "#A8344F"} strokeWidth="3" fill="none" />
          <rect x="117" y="92" width="6" height="48" fill="rgba(255,255,255,0.4)" />
          <ellipse cx="120" cy="142" rx="26" ry="5" fill="rgba(255,255,255,0.35)" />
          <path d="M100 38 q-2 10 2 18" stroke="rgba(255,255,255,0.5)" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case "can":
      return (
        <g>
          <ellipse cx="120" cy="152" rx="30" ry="6" fill="rgba(0,0,0,0.4)" />
          <rect x="94" y="40" width="52" height="108" rx="9" fill="#2F6B4F" />
          <rect x="94" y="40" width="52" height="16" rx="8" fill="#BFC8C4" />
          <rect x="94" y="80" width="52" height="36" fill="#F4ECDD" />
          <path d="M106 108 q14 -26 28 0z" fill="#B4491F" />
          <circle cx="120" cy="92" r="6" fill="#55632B" />
          <rect x="100" y="48" width="8" height="90" fill="rgba(255,255,255,0.18)" />
        </g>
      );
    case "soda":
      return (
        <g>
          <ellipse cx="120" cy="152" rx="32" ry="6" fill="rgba(0,0,0,0.4)" />
          <path d="M92 34 h56 l-6 114 h-44z" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
          <path d="M96 62 h48 l-4 82 h-40z" fill="#CFE79B" opacity="0.85" />
          {[[108, 120], [124, 100], [118, 132], [132, 116], [112, 88]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3" fill="rgba(255,255,255,0.7)" />
          ))}
          <circle cx="132" cy="62" r="14" fill="#F3E15E" /><circle cx="132" cy="62" r="9" fill="#FBF3A8" />
          <path d="M104 52 q4 -26 24 -22 q-2 20 -24 22z" fill="#4F8F3B" />
        </g>
      );
    case "cocktail":
      return (
        <g>
          <ellipse cx="120" cy="152" rx="34" ry="6" fill="rgba(0,0,0,0.4)" />
          <path d="M72 44 h96 q-2 34 -48 50 q-46 -16 -48 -50z" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
          <path d="M78 54 h84 q-4 26 -42 38 q-38 -12 -42 -38z" fill="#2A140C" />
          <path d="M80 54 h80 q-2 10 -8 16 q-32 8 -64 0 q-6 -6 -8 -16z" fill="#E2C48A" />
          {[100, 120, 140].map((x) => (
            <ellipse key={x} cx={x} cy="58" rx="5" ry="3" fill="#4B2A18" />
          ))}
          <rect x="117" y="92" width="6" height="52" fill="rgba(255,255,255,0.4)" />
          <ellipse cx="120" cy="146" rx="28" ry="5" fill="rgba(255,255,255,0.35)" />
        </g>
      );
    default:
      return null;
  }
}

/** Dish photography when approved locally; falls back to procedural plate art only for queued items. */
export function DishArt({ kind, id = "", alt, priority = false, className }: Props) {
  const gid = useId();
  const photo = id ? EMBER_DISH_PHOTOS[id] : undefined;
  if (photo) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={photo.src} srcSet={photo.srcSet} sizes={priority ? "100vw" : "auto, (max-width: 768px) 92vw, 36vw"}
        alt={alt ?? photo.alt}
        width={photo.width}
        height={photo.height}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : undefined}
        className={className}
      />
    );
  }
  const [a, b] = BG[kind];
  return (
    <svg viewBox="0 0 240 180" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`${gid}-bg`} cx="50%" cy="38%" r="75%">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </radialGradient>
        <radialGradient id={`${gid}-glow`} cx="50%" cy="100%" r="70%">
          <stop offset="0" stopColor="#FF8A3D" stopOpacity="0.32" />
          <stop offset="1" stopColor="#FF8A3D" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="240" height="180" fill={`url(#${gid}-bg)`} />
      <rect width="240" height="180" fill={`url(#${gid}-glow)`} />
      <g transform="translate(0 6)">
        <Art kind={kind} id={id} />
      </g>
    </svg>
  );
}
