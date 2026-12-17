import { useId } from "react";
import type { ArtParams, ShotKind } from "../types";
import { Exterior } from "./exteriors";
import { Interior } from "./interiors";
import { H, W } from "./shared";

const LABELS: Record<ShotKind, string> = {
  exterior: "Exterior",
  living: "Living room",
  kitchen: "Kitchen",
  bedroom: "Main bedroom",
  view: "Balcony and outlook",
  garden: "Garden and pool",
};

export const shotLabel = (shot: ShotKind) => LABELS[shot];

interface Props {
  art: ArtParams;
  shot: ShotKind;
  /** Accessible description; omit when the image is decorative. */
  label?: string;
  className?: string;
}

/** A procedural architectural render for one photograph slot of a listing. */
export function ListingImage({ art, shot, label, className }: Props) {
  const raw = useId();
  const id = `ar${raw.replace(/[^a-zA-Z0-9]/g, "")}`;
  // Vary the interior palette per shot so the gallery is not repetitive.
  const variant: ArtParams = shot === "exterior" ? art : { ...art, seed: art.seed + shot.length * 3, hue: art.hue + 8 };
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      {shot === "exterior" ? <Exterior id={id} art={variant} /> : <Interior id={id} art={variant} shot={shot} />}
    </svg>
  );
}
