import { useId } from "react";
import { luminance, mix, shade } from "../colour";
import { productPhoto } from "../media";
import type { ArtForm } from "../types";
import { FORMS } from "./forms";
import type { Paint } from "./forms";

interface ProductArtProps { form: ArtForm; c1: string; c2: string; productId?: string; colourId?: string; className?: string }

/** Renders approved local studio photography when available; falls back to SVG while assets are queued. */
export function ProductArt({ form, c1, c2, productId, colourId, className }: ProductArtProps) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const media = productPhoto(productId, colourId);
  if (media) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={media.src} srcSet={media.srcSet} sizes="128px"
        alt={media.alt}
        width={media.width}
        height={media.height}
        loading="lazy"
        decoding="async"
        className={className}
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
      />
    );
  }
  const url = (n: string) => `url(#${id}${n})`;
  const dark = luminance(c1) < 0.12;
  const light = dark ? mix(c1, "#ffffff", 0.78) : mix(c1, "#ffffff", 0.55);
  const paint: Paint = {
    m: url("m"), d: url("d"), a: url("a"), h: url("h"), glass: url("g"), grille: url("p"), glow: url("w"), orb: url("o"), c1, c2, light, dark: shade(c1, -0.55),
  };
  return (
    <svg className={className} viewBox="0 0 400 400" role="presentation" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor={shade(c1, dark ? 0.32 : 0.28)} />
          <stop offset="0.45" stopColor={c1} />
          <stop offset="1" stopColor={shade(c1, -0.42)} />
        </linearGradient>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(c1, -0.5)} />
          <stop offset="1" stopColor={shade(c1, -0.8)} />
        </linearGradient>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shade(c2, 0.3)} />
          <stop offset="0.5" stopColor={c2} />
          <stop offset="1" stopColor={shade(c2, -0.45)} />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="0.28" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor={c2} stopOpacity="0.28" />
        </linearGradient>
        <radialGradient id={`${id}o`} cx="0.38" cy="0.32" r="0.9">
          <stop offset="0" stopColor="#fffdf6" />
          <stop offset="0.5" stopColor={mix("#f4ecda", c1, 0.35)} />
          <stop offset="1" stopColor={mix("#bfb39a", c1, 0.5)} />
        </radialGradient>
        <radialGradient id={`${id}w`}><stop offset="0" stopColor="#ffe9b8" /><stop offset="1" stopColor="#ffe9b8" stopOpacity="0" /></radialGradient>
        <pattern id={`${id}p`} width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="1.7" fill={shade(c1, -0.6)} opacity="0.55" /></pattern>
      </defs>
      {FORMS[form](paint)}
    </svg>
  );
}
