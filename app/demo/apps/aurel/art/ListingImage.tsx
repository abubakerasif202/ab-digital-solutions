import { useId } from "react";
import { AUREL_LISTING_PHOTOS } from "../media";
import type { ArtParams, ShotKind } from "../types";
import { Exterior } from "./exteriors";
import { Interior } from "./interiors";
import { H, W } from "./shared";

const LABELS: Record<ShotKind, string> = {
  exterior: "Exterior",
  living: "Living room",
  kitchen: "Kitchen",
  bedroom: "Main bedroom",
  bathroom: "Bathroom",
  view: "Balcony and outlook",
  garden: "Garden and pool",
  aerial: "Aerial view",
};

export const shotLabel = (shot: ShotKind) => LABELS[shot];

interface Props {
  art: ArtParams;
  shot: ShotKind;
  /** Optional listing id used to resolve approved local architectural photography. */
  listingId?: string;
  priority?: boolean;
  /** Accessible description; omit when the image is decorative. */
  label?: string;
  className?: string;
}

/** Renders approved local architectural photography when available; falls back to SVG while assets are queued. */
export function ListingImage({ art, shot, listingId, priority = false, label, className }: Props) {
  const raw = useId();
  const id = `ar${raw.replace(/[^a-zA-Z0-9]/g, "")}`;
  const photo = listingId ? AUREL_LISTING_PHOTOS[listingId]?.[shot] : undefined;
  if (photo) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={photo.src} srcSet={photo.srcSet} sizes={priority ? "100vw" : "auto, (max-width: 768px) 100vw, 50vw"}
        alt={label ?? photo.alt}
        width={photo.width}
        height={photo.height}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : undefined}
        className={className}
        style={{ objectFit: "cover" }}
      />
    );
  }
  // Vary the interior palette per shot so the gallery is not repetitive.
  const variant: ArtParams = shot === "exterior" ? art : { ...art, seed: art.seed + shot.length * 3, hue: art.hue + 8 };
  const fallbackShot: Exclude<ShotKind, "bathroom" | "aerial"> = shot === "bathroom" ? "bedroom" : shot === "aerial" ? "exterior" : shot;
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      {fallbackShot === "exterior" ? <Exterior id={id} art={variant} /> : <Interior id={id} art={variant} shot={fallbackShot} />}
    </svg>
  );
}
