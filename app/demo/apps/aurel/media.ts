import type { ShotKind } from "./types";
import { photos, type Photo } from "../../photos";

const listings: Record<string, Partial<Record<ShotKind, Photo>>> = {};
for (const [stem, photo] of Object.entries(photos)) {
  if (!stem.startsWith("aurel-l-")) continue;
  const split = stem.lastIndexOf("-");
  const id = stem.slice("aurel-".length, split);
  (listings[id] ??= {})[stem.slice(split + 1) as ShotKind] = photo;
}
export const AUREL_LISTING_PHOTOS = listings;
export const AUREL_HERO = photos["aurel-hero"];
