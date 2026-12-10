export type Hero3DQuality = "mobile" | "tablet" | "desktop";
export type Hero3DMode = "fallback" | Hero3DQuality;

export interface Hero3DCapabilities {
  ready: boolean;
  stageVisible: boolean;
  documentHidden: boolean;
  activated: boolean;
  prefersReducedMotion: boolean;
  isMobileViewport: boolean;
  isTabletViewport: boolean;
  isCoarsePointer: boolean;
  saveData: boolean;
  hardwareConcurrency?: number;
  deviceMemory?: number;
}

/**
 * Selects the Hero3DExperience rendering tier from viewport, motion, and device capability signals.
 * Avoids black screens or stalled GPUs on genuinely constrained devices while allowing standard
 * laptops/desktops (including 4-core machines) to render the lit 3D scene smoothly.
 */
export function selectHero3DMode(cap: Hero3DCapabilities): Hero3DMode {
  if (
    !cap.ready
    || (!cap.activated && (!cap.stageVisible || cap.documentHidden))
    || cap.prefersReducedMotion
    || cap.isMobileViewport
    || cap.isCoarsePointer
    || cap.saveData
  ) {
    return "fallback";
  }

  const severelyConstrained = (typeof cap.hardwareConcurrency === "number" && cap.hardwareConcurrency > 0 && cap.hardwareConcurrency <= 2)
    || (typeof cap.deviceMemory === "number" && cap.deviceMemory > 0 && cap.deviceMemory <= 2);

  if (severelyConstrained) return "fallback";
  return cap.isTabletViewport ? "tablet" : "desktop";
}

/** Balanced studio three-point + hemisphere lighting rig for the Gilt & Ruby hero sculpture. */
export const HERO_3D_LIGHTING = {
  ambient: { color: 0xf4e8d2, intensity: 0.72 },
  hemisphere: { skyColor: 0xffe8c2, groundColor: 0x2b121c, intensity: 0.65 },
  key: { color: 0xffdfab, intensity: 1.55, position: [3.2, 4.1, 5.4] as const },
  fill: { color: 0x8ea9d4, intensity: 0.78, position: [-4.4, 1.8, 4.2] as const },
  rim: { color: 0xd42246, intensity: 2.2, distance: 12, decay: 2, position: [-2.6, -1.6, 3.4] as const },
  toneMappingExposure: 1.15,
} as const;

export const HERO_SWEEP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

/**
 * Gilt specular sheen + subtle angle-reactive rim highlight over the loaded monogram artwork.
 * Uses Three's tonemapping and colorspace output chunks so additive highlights stay calibrated
 * under ACESFilmicToneMapping + SRGBColorSpace and never sample unbound textures.
 */
export const HERO_SWEEP_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uArtwork;
  uniform float uHasTexture;
  uniform float uProgress;
  uniform float uSweepStrength;
  uniform vec2 uPointer;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    if (uHasTexture < 0.5) discard;
    vec4 texel = texture2D(uArtwork, vUv);
    if (texel.a < 0.02) discard;

    // Travelling champagne-gold specular band across the monogram
    float diag = vUv.x + vUv.y * 0.22;
    float band = pow(max(0.0, 1.0 - abs(diag - uProgress) / 0.14), 2.2) * uSweepStrength;

    // Subtle pointer-reactive studio sheen so the sculpture catches light smoothly while idling
    vec2 sheenCenter = vec2(0.5 + uPointer.x * 0.28, 0.5 - uPointer.y * 0.22);
    float sheen = exp(-dot(vUv - sheenCenter, vUv - sheenCenter) * 4.8) * 0.18;

    // Soft grazing-angle gilt rim
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - clamp(abs(dot(normalize(vNormal), viewDir)), 0.0, 1.0), 2.4) * 0.14;

    vec3 giltHighlight = texel.rgb * vec3(1.0, 0.89, 0.66) * (band * 0.42 + sheen + fresnel);
    float alpha = texel.a * clamp(band * 0.36 + sheen + fresnel, 0.0, 0.55);

    gl_FragColor = vec4(giltHighlight, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
