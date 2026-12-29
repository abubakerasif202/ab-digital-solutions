// Bump this when the bytes of a studio asset change. The public files keep
// stable names; only the URL segment is versioned, and Next rewrites it back.
export const STUDIO_ASSET_REV = "r8";

export const monogramUrl = `/studio/${STUDIO_ASSET_REV}/ab-monogram.glb`;
export const environmentUrl = `/studio/${STUDIO_ASSET_REV}/room-environment.envdata`;

/** Overview uses the 512px frame. The gallery room asks for the detail frame. */
export function screenTextureUrl(slug: string, crisp: boolean) {
  return `/studio/${STUDIO_ASSET_REV}/screens/${slug}${crisp ? "@2x" : ""}.webp`;
}

export const studioTextureUrls = {
  marbleAlbedo: `/studio/${STUDIO_ASSET_REV}/textures/marble-albedo.webp`,
  marbleNormal: `/studio/${STUDIO_ASSET_REV}/textures/marble-normal.webp`,
  marbleRough: `/studio/${STUDIO_ASSET_REV}/textures/marble-rough.webp`,
  graniteAlbedo: `/studio/${STUDIO_ASSET_REV}/textures/granite-albedo.webp`,
  graniteNormal: `/studio/${STUDIO_ASSET_REV}/textures/granite-normal.webp`,
  graniteRough: `/studio/${STUDIO_ASSET_REV}/textures/granite-rough.webp`,
  walnutAlbedo: `/studio/${STUDIO_ASSET_REV}/textures/walnut-albedo.webp`,
  walnutNormal: `/studio/${STUDIO_ASSET_REV}/textures/walnut-normal.webp`,
  walnutRough: `/studio/${STUDIO_ASSET_REV}/textures/walnut-rough.webp`,
  terraceAlbedo: `/studio/${STUDIO_ASSET_REV}/textures/terrace-albedo.webp`,
  terraceNormal: `/studio/${STUDIO_ASSET_REV}/textures/terrace-normal.webp`,
  terraceRough: `/studio/${STUDIO_ASSET_REV}/textures/terrace-rough.webp`,
  velvetNormal: `/studio/${STUDIO_ASSET_REV}/textures/velvet-normal.webp`,
  velvetRough: `/studio/${STUDIO_ASSET_REV}/textures/velvet-rough.webp`,
  asphaltAlbedo: `/studio/${STUDIO_ASSET_REV}/textures/asphalt-albedo.webp`,
  asphaltNormal: `/studio/${STUDIO_ASSET_REV}/textures/asphalt-normal.webp`,
  asphaltRough: `/studio/${STUDIO_ASSET_REV}/textures/asphalt-rough.webp`,
} as const;

export const studioModelUrls = {
  reception: `/studio/${STUDIO_ASSET_REV}/models/reception.glb`,
  loungeChair: `/studio/${STUDIO_ASSET_REV}/models/lounge-chair.glb`,
  concierge: `/studio/${STUDIO_ASSET_REV}/models/concierge.glb`,
  accentChair: `/studio/${STUDIO_ASSET_REV}/models/accent-chair.glb`,
  terraceSofa: `/studio/${STUDIO_ASSET_REV}/models/terrace-sofa.glb`,
  coffeeTable: `/studio/${STUDIO_ASSET_REV}/models/coffee-table.glb`,
  indoorPlant: `/studio/${STUDIO_ASSET_REV}/models/indoor-plant.glb`,
  botanicalFeature: `/studio/${STUDIO_ASSET_REV}/models/botanical-feature.glb`,
  brassVase: `/studio/${STUDIO_ASSET_REV}/models/brass-vase.glb`,
  pendantLamp: `/studio/${STUDIO_ASSET_REV}/models/pendant-lamp.glb`,
  charReceptionist: `/studio/${STUDIO_ASSET_REV}/models/char-receptionist.glb`,
  charDeveloper: `/studio/${STUDIO_ASSET_REV}/models/char-developer.glb`,
  charDesigner: `/studio/${STUDIO_ASSET_REV}/models/char-designer.glb`,
  charWalker: `/studio/${STUDIO_ASSET_REV}/models/char-walker.glb`,
} as const;
