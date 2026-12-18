import { photos } from "../../photos";

export type VantaViewId = "front" | "angle" | "profile" | "detail";

export function primaryView(product: string, colour: string) {
  const prefix = `vanta-${product}-${colour}-`;
  return !photos[prefix + "front"] && photos[prefix + "studio"] ? "studio" : "front";
}

export function productPhoto(product?: string, colour?: string, view: VantaViewId = "front") {
  if (!product || !colour) return undefined;
  const shot = view === "front" ? primaryView(product, colour) : view;
  return photos[`vanta-${product}-${colour}-${shot}`];
}

/** Keep the actual colour and distinguish crops from separately photographed views. */
export function galleryPhoto(product: string | undefined, colour: string, view: VantaViewId) {
  const exact = productPhoto(product, colour, view);
  if (exact) return { photo: exact, crop: false };
  if (view !== "angle" && view !== "detail") return undefined;
  const photo = productPhoto(product, colour, view === "angle" ? "front" : "profile");
  return photo ? { photo, crop: true } : undefined;
}

export const VANTA_COLLECTION_PHOTOS = Object.fromEntries(
  Object.entries(photos).filter(([key]) => key.startsWith("vanta-collection-"))
    .map(([key, photo]) => [key.slice("vanta-collection-".length), photo]),
);
const hero = photos["vanta-hero"];
export const VANTA_HERO_PHOTOS = hero ? { desktop: hero, mobile: hero } : null;
