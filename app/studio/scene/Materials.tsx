import { createContext, useContext, useEffect, useLayoutEffect, useMemo, type ReactNode } from "react";
import { useStudioTexture } from "./load-model";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { studioTextureUrls } from "../studio-assets";
import { createBlockResources } from "./block-resources";

type TextureSet = {
  marbleAlbedo: THREE.Texture;
  marbleNormal: THREE.Texture;
  marbleRough: THREE.Texture;
  graniteAlbedo: THREE.Texture;
  graniteNormal: THREE.Texture;
  graniteRough: THREE.Texture;
  walnutAlbedo: THREE.Texture;
  walnutNormal: THREE.Texture;
  walnutRough: THREE.Texture;
  terraceAlbedo: THREE.Texture;
  terraceNormal: THREE.Texture;
  terraceRough: THREE.Texture;
  velvetNormal: THREE.Texture;
  velvetRough: THREE.Texture;
};

// Deterministic anisotropic brushed-metal roughness map (256px) for champagne brass.
function createBrushedBrassRoughness() {
  const brush = document.createElement("canvas");
  brush.width = brush.height = 256;
  const brushCtx = brush.getContext("2d")!;
  for (let y = 0; y < 256; y++) {
    const shade = Math.round(76 + Math.sin(y * 91.7) * 20 + Math.cos(y * 23.3) * 10);
    brushCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    brushCtx.fillRect(0, y, 256, 1);
  }
  const roughness = new THREE.CanvasTexture(brush);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  return roughness;
}

function configureTile(tex: THREE.Texture, repeatX: number, repeatY: number, isColor: boolean, anisotropy: number) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
}

type LibraryContext = {
  textures: TextureSet;
  brassRough: THREE.CanvasTexture;
};

const Library = createContext<LibraryContext | null>(null);
const Blocks = createContext<ReturnType<typeof createBlockResources> | null>(null);

export function useBlockResources(color: string, metalness: number, roughness: number) {
  const resources = useContext(Blocks);
  if (!resources) throw new Error("Blocks need MaterialLibrary");
  return resources.get(color, metalness, roughness);
}

export function useStudioTextures() {
  return useContext(Library);
}

export const MATERIAL_TEXTURE_URLS: string[] = [
  studioTextureUrls.marbleAlbedo,
  studioTextureUrls.marbleNormal,
  studioTextureUrls.marbleRough,
  studioTextureUrls.graniteAlbedo,
  studioTextureUrls.graniteNormal,
  studioTextureUrls.graniteRough,
  studioTextureUrls.walnutAlbedo,
  studioTextureUrls.walnutNormal,
  studioTextureUrls.walnutRough,
  studioTextureUrls.terraceAlbedo,
  studioTextureUrls.terraceNormal,
  studioTextureUrls.terraceRough,
  studioTextureUrls.velvetNormal,
  studioTextureUrls.velvetRough,
];

export function MaterialLibrary({ children }: { children: ReactNode }) {
  const gl = useThree((state) => state.gl);
  const [
    marbleAlbedo, marbleNormal, marbleRough,
    graniteAlbedo, graniteNormal, graniteRough,
    walnutAlbedo, walnutNormal, walnutRough,
    terraceAlbedo, terraceNormal, terraceRough,
    velvetNormal, velvetRough,
  ] = useStudioTexture(MATERIAL_TEXTURE_URLS);

  const textures = useMemo<TextureSet>(() => ({
    marbleAlbedo, marbleNormal, marbleRough,
    graniteAlbedo, graniteNormal, graniteRough,
    walnutAlbedo, walnutNormal, walnutRough,
    terraceAlbedo, terraceNormal, terraceRough,
    velvetNormal, velvetRough,
  }), [
    marbleAlbedo, marbleNormal, marbleRough,
    graniteAlbedo, graniteNormal, graniteRough,
    walnutAlbedo, walnutNormal, walnutRough,
    terraceAlbedo, terraceNormal, terraceRough,
    velvetNormal, velvetRough,
  ]);

  useLayoutEffect(() => {
    const aniso = Math.min(4, gl.capabilities.getMaxAnisotropy());
    configureTile(textures.marbleAlbedo, 2, 2, true, aniso);
    configureTile(textures.marbleNormal, 2, 2, false, aniso);
    configureTile(textures.marbleRough, 2, 2, false, aniso);
    configureTile(textures.graniteAlbedo, 6, 5, true, aniso);
    configureTile(textures.graniteNormal, 6, 5, false, aniso);
    configureTile(textures.graniteRough, 6, 5, false, aniso);
    configureTile(textures.walnutAlbedo, 2, 2, true, aniso);
    configureTile(textures.walnutNormal, 2, 2, false, aniso);
    configureTile(textures.walnutRough, 2, 2, false, aniso);
    configureTile(textures.terraceAlbedo, 7, 3, true, aniso);
    configureTile(textures.terraceNormal, 7, 3, false, aniso);
    configureTile(textures.terraceRough, 7, 3, false, aniso);
    configureTile(textures.velvetNormal, 3, 3, false, aniso);
    configureTile(textures.velvetRough, 3, 3, false, aniso);
  }, [textures, gl]);

  const brassRough = useMemo(() => createBrushedBrassRoughness(), []);
  const blocks = useMemo(() => createBlockResources(), []);
  const value = useMemo(() => ({ textures, brassRough }), [textures, brassRough]);

  useEffect(() => () => {
    brassRough.dispose();
    blocks.dispose();
  }, [brassRough, blocks]);

  return (
    <Library.Provider value={value}>
      <Blocks.Provider value={blocks}>{children}</Blocks.Provider>
    </Library.Provider>
  );
}

const MARBLE_NORMAL_SCALE = new THREE.Vector2(0.35, 0.35);
const GRANITE_NORMAL_SCALE = new THREE.Vector2(0.32, 0.32);
const WALNUT_NORMAL_SCALE = new THREE.Vector2(0.45, 0.45);
const TERRACE_NORMAL_SCALE = new THREE.Vector2(0.48, 0.48);
const VELVET_NORMAL_SCALE = new THREE.Vector2(0.35, 0.35);

/** Nero Marquina / Portoro dark architectural marble with subtle warm veining (Poly Haven CC0). */
export function MarbleMaterial({ color = "#4a403c" }: { color?: string } = {}) {
  const lib = useContext(Library);
  return (
    <meshStandardMaterial
      map={lib?.textures.marbleAlbedo}
      normalMap={lib?.textures.marbleNormal}
      normalScale={MARBLE_NORMAL_SCALE}
      roughnessMap={lib?.textures.marbleRough}
      color={color}
      roughness={0.28}
      metalness={0.14}
      envMapIntensity={1.25}
    />
  );
}

/** Brushed champagne-gold architectural brass. */
export function BrassMaterial({ color = "#d2af66" }: { color?: string } = {}) {
  const lib = useContext(Library);
  return (
    <meshStandardMaterial
      color={color}
      metalness={0.9}
      roughness={0.44}
      roughnessMap={lib?.brassRough}
      envMapIntensity={1.25}
    />
  );
}

/** Honed dark basalt/granite architectural floor — breaks up specular hotspots naturally. */
export function GraniteFloorMaterial({ color = "#cfd4dc", roughness = 0.48 }: { color?: string; roughness?: number } = {}) {
  const lib = useContext(Library);
  return (
    <meshStandardMaterial
      map={lib?.textures.graniteAlbedo}
      normalMap={lib?.textures.graniteNormal}
      normalScale={GRANITE_NORMAL_SCALE}
      roughnessMap={lib?.textures.graniteRough}
      color={color}
      roughness={roughness}
      metalness={0.14}
      envMapIntensity={1.08}
    />
  );
}

/** Smoked architectural black walnut millwork (Poly Haven CC0). */
export function WalnutMaterial({ color = "#cbbba8" }: { color?: string } = {}) {
  const lib = useContext(Library);
  return (
    <meshStandardMaterial
      map={lib?.textures.walnutAlbedo}
      normalMap={lib?.textures.walnutNormal}
      normalScale={WALNUT_NORMAL_SCALE}
      roughnessMap={lib?.textures.walnutRough}
      color={color}
      roughness={0.62}
      metalness={0.04}
      envMapIntensity={0.85}
    />
  );
}

/** Honed Sydney sandstone paving for the rooftop terrace (Poly Haven CC0). */
export function TerraceStoneMaterial({ color = "#d9cfc2" }: { color?: string } = {}) {
  const lib = useContext(Library);
  return (
    <meshStandardMaterial
      map={lib?.textures.terraceAlbedo}
      normalMap={lib?.textures.terraceNormal}
      normalScale={TERRACE_NORMAL_SCALE}
      roughnessMap={lib?.textures.terraceRough}
      color={color}
      roughness={0.84}
      metalness={0.04}
      envMapIntensity={0.7}
    />
  );
}

/** Tactile ruby velour upholstery for luxury seating (Poly Haven CC0). */
export function VelvetMaterial({ color = "#6d172c" }: { color?: string } = {}) {
  const lib = useContext(Library);
  return (
    <meshStandardMaterial
      normalMap={lib?.textures.velvetNormal}
      normalScale={VELVET_NORMAL_SCALE}
      roughnessMap={lib?.textures.velvetRough}
      color={color}
      roughness={0.9}
      metalness={0.03}
      envMapIntensity={0.65}
    />
  );
}
