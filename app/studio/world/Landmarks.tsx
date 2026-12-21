"use client";

import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { useSceneClock } from "./SceneClock";
import { layout } from "./world-layout";
import { mulberry32 } from "./sim/rng";
import { disposeAfterNextFrames } from "./deferred-dispose";

/** Nocturnal Sydney harbour haze colour for `scene.fog` and the horizon. Landmarks bake their own haze and ignore fog. */
export const skyFog = "#0b0e16";
/** Camera `far` must be at least this for the dome and the farthest backdrop to render. */
export const landmarkFarClip = 420;

const SKY_RADIUS = 340;
const RIDGE_RADIUS = 312;
const OPERA_AT: [number, number, number] = [-35, 0, -150]; // leave both landmark silhouettes inside the portrait opening
const HAZE = new THREE.Color(skyFog);
const haze = (hex: string, amount: number) => new THREE.Color(hex).lerp(HAZE, amount);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Stylised backdrop only: nothing here claims to be the studio's real location.
type Bag = ReturnType<typeof createBag>;
function createBag() {
  const list: THREE.BufferGeometry[] = [];
  const origin = new THREE.Vector3();
  let scale = 1;
  return {
    /** Everything added afterwards is shifted by this world offset (lets a landmark be modelled locally). */
    setOrigin(x: number, y: number, z: number, uniformScale = 1) { origin.set(x, y, z); scale = uniformScale; },
    add(source: THREE.BufferGeometry, color: THREE.Color | null) {
      const g = source.index ? source.toNonIndexed() : source;
      if (g !== source) source.dispose();
      g.deleteAttribute("uv");
      g.scale(scale, scale, scale).translate(origin.x, origin.y, origin.z);
      if (color) {
        const count = g.getAttribute("position").count;
        const colors = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) { colors[i * 3] = color.r; colors[i * 3 + 1] = color.g; colors[i * 3 + 2] = color.b; }
        g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      }
      list.push(g);
    },
    box(size: [number, number, number], pos: [number, number, number], color: THREE.Color, rotZ = 0) {
      const g = new THREE.BoxGeometry(...size);
      if (rotZ) g.rotateZ(rotZ);
      g.translate(...pos);
      this.add(g, color);
    },
    strut(from: [number, number, number], to: [number, number, number], radius: number, color: THREE.Color, segs = 5) {
      const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
      const dir = b.clone().sub(a);
      const len = dir.length();
      if (len < 1e-4) return;
      const g = new THREE.CylinderGeometry(radius, radius, len, segs);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      g.applyQuaternion(q);
      g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      this.add(g, color);
    },
    build() { return list.length ? mergeGeometries(list) : null; },
    dispose() { list.forEach((g) => g.dispose()); list.length = 0; },
  };
}

function buildSky() {
  const geometry = new THREE.SphereGeometry(SKY_RADIUS, 96, 64);
  const stops: Array<[number, THREE.Color]> = [
    [-1, new THREE.Color(skyFog)],
    [-0.04, new THREE.Color("#161524")],
    [0, new THREE.Color("#543444")],
    [0.07, new THREE.Color("#34324e")],
    [0.2, new THREE.Color("#172947")],
    [0.5, new THREE.Color("#090c17")],
    [1, new THREE.Color("#04060b")],
  ];
  const horizonGlow = new THREE.Color("#d98b52");
  const rubyWash = new THREE.Color("#9e1834");
  const duskBlue = new THREE.Color("#375e87");
  const sun = new THREE.Vector3(0.32, 0.07, -0.94).normalize();
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const dir = new THREE.Vector3();
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    dir.fromBufferAttribute(position, i).normalize();
    let k = 1;
    while (k < stops.length - 1 && dir.y > stops[k][0]) k++;
    const [t0, c0] = stops[k - 1], [t1, c1] = stops[k];
    color.copy(c0).lerp(c1, smooth(t0, t1, dir.y));
    const horizonBand = 1 - smooth(0, 0.34, Math.abs(dir.y));
    color.lerp(horizonGlow, Math.pow(Math.max(0, dir.dot(sun)), 4.5) * 0.3 * horizonBand);
    color.lerp(rubyWash, Math.pow(Math.max(0, -dir.z), 2.8) * 0.16 * horizonBand);
    color.lerp(duskBlue, smooth(0.06, 0.28, dir.y) * (1 - smooth(0.28, 0.62, dir.y)) * 0.14);
    colors.set([color.r, color.g, color.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material);
  const drift = { value: 0 }, vapour = { value: new THREE.Color() };
  material.onBeforeCompile = shader => {
    shader.uniforms.drift = drift;
    shader.uniforms.vapour = vapour;
    shader.vertexShader = "varying vec3 skyDir;\n"+shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n skyDir = position;");
    shader.fragmentShader = `
      varying vec3 skyDir;
      uniform float drift;
      uniform vec3 vapour;
      float skyHash(vec2 p) {
        vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));
        v+=dot(v,v.yzx+19.19);
        return fract((v.x+v.y)*v.z);
      }
      float cloudNoise(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(skyHash(i),skyHash(i+vec2(1,0)),f.x),
                   mix(skyHash(i+vec2(0,1)),skyHash(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      vec3 direction=normalize(skyDir);
      vec2 p=direction.xz*vec2(1.9,3.4)/max(.04,direction.y)+vec2(drift,0.);
      float vapourMask=cloudNoise(p)*.56+cloudNoise(p*2.2)*.28+cloudNoise(p*5.1)*.16;
      float coverage=smoothstep(.45,.79,vapourMask)*smoothstep(.025,.17,direction.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vapour,coverage*.39);
    `);
  };
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  mesh.userData.studioOcclusion = false;
  return { mesh, geometry, material, drift, vapour };
}

function buildStars(detail: number) {
  const count = detail >= 2 ? 260 : detail === 1 ? 150 : 80;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const rng = mulberry32(1932);
  const warm = new THREE.Color("#f6e4be");
  const cool = new THREE.Color("#bdd2f0");
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(0.14 + rng() * 0.84);
    const r = SKY_RADIUS - 6;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    c.copy(cool).lerp(warm, rng()).multiplyScalar(0.35 + rng() * 0.6);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({ size: 1.55, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.82, fog: false, depthWrite: false, toneMapped: false });
  const points = new THREE.Points(geometry, material);
  points.renderOrder = -999;
  points.frustumCulled = false;
  points.userData.studioOcclusion = false;
  return { mesh: points, geometry, material };
}

function buildWater() {
  const geometry = new THREE.PlaneGeometry(660, 290);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, layout.harbour.waterY, layout.harbour.waterZ - 145);
  const time = { value: 0 };
  // Multi-octave harbour wave normal shader with analytic Fresnel landmark + skyline reflections.
  const material = new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      uTime: time,
      uDeep: { value: new THREE.Color("#060e18") },
      uSky: { value: new THREE.Color("#354663") },
      uGold: { value: new THREE.Color("#e8a856") },
      uRuby: { value: new THREE.Color("#c02948") },
      uOpal: { value: new THREE.Color("#f0dfc0") },
      uCyan: { value: new THREE.Color("#4e7ea0") },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeep, uSky, uGold, uRuby, uOpal, uCyan;
      varying vec3 vWorld;

      vec2 projectLight(vec3 ray, float shoreZ) {
        float distanceToShore = max(0.0, vWorld.z - shoreZ) / max(-ray.z, 0.09);
        return vWorld.xy + ray.xy * distanceToShore;
      }
      float envelope(vec2 point, vec2 centre, vec2 size) {
        vec2 q = (point - centre) / size;
        return exp(-dot(q, q));
      }
      void main() {
        float distanceFromCamera = distance(cameraPosition, vWorld);
        vec2 p = vWorld.xz;
        // Four directional harbour swells create realistic capillary shimmer without reflection render targets.
        float a = cos(dot(p, vec2(0.36, 1.44)) + uTime * 1.55);
        float b = cos(dot(p, vec2(-0.62, 2.08)) - uTime * 1.18);
        float c = cos(dot(p, vec2(0.22, 0.54)) + uTime * 0.78);
        float d = sin(dot(p, vec2(1.15, -1.72)) + uTime * 2.15);
        float fine = 1.0 - smoothstep(22.0, 165.0, distanceFromCamera);
        vec3 normal = normalize(vec3(
          (a * 0.0065 - b * 0.0075 + d * 0.004) * fine + c * 0.014,
          1.0,
          (a * 0.025 + b * 0.02 + d * 0.009) * fine + c * 0.032
        ));
        vec3 eye = normalize(cameraPosition - vWorld);
        vec3 ray = reflect(-eye, normal);
        float horizon = clamp(1.0 - abs(ray.y), 0.0, 1.0);
        float fresnel = 0.06 + 0.68 * pow(clamp(1.0 - dot(normal, eye), 0.0, 1.0), 4.0);
        vec3 color = mix(uDeep, uSky, 0.14 + fresnel * horizon);

        vec2 opera = projectLight(ray, -150.0);
        vec2 bridge = projectLight(ray, -175.0);
        vec2 city = projectLight(ray, -261.0);
        float facingShore = smoothstep(0.1, 0.58, -ray.z);
        float glint = clamp(0.62 + (a + c) * 0.16 + b * 0.08 + d * 0.06 * fine, 0.0, 1.15);

        vec3 shore = uOpal * envelope(opera, vec2(-46.0, 14.0), vec2(23.0, 19.0)) * 0.82;
        shore += uGold * envelope(opera, vec2(-46.0, 5.0), vec2(26.0, 6.0)) * 0.45;
        shore += uGold * envelope(bridge, vec2(46.0, 22.0), vec2(68.0, 4.2)) * 0.82;
        shore += uRuby * envelope(bridge, vec2(74.0, 21.0), vec2(36.0, 14.0)) * 0.75;
        shore += uGold * envelope(city, vec2(128.0, 22.0), vec2(92.0, 24.0)) * 0.52;
        shore += uCyan * envelope(city, vec2(-120.0, 15.0), vec2(65.0, 16.0)) * 0.24;

        color += shore * facingShore * glint * (0.24 + 0.76 * fresnel);
        // Subtle organic horizon ripple catchlight (non-periodic)
        float swell = clamp((a * 0.45 + b * 0.35 + c * 0.2) * 0.5 + 0.5, 0.0, 1.0);
        color += mix(uSky, uGold, 0.3) * pow(swell, 6.0) * fine * horizon * 0.14;
        // Broken vertical reflections below the bridge deck lamps.
        float lamps = pow(max(0.0,cos(bridge.x * 1.42 + b * .65)), 8.0);
        color += uGold * lamps * glint * facingShore * envelope(bridge, vec2(46.0,15.0), vec2(64.0,16.0)) * .27;
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.studioOcclusion = false;
  return { mesh, geometry, material, update: (seconds: number) => { time.value = seconds; } };
}

// Sculpted Sydney Opera House sail shells: ceramic tile ribbing with warm architectural champagne uplighting.
function addShell(bag: Bag, detail: number, x: number, z: number, height: number, yaw: number, baseY: number) {
  const theta = 1.32, spread = 0.82;
  const radius = height / (1 - Math.cos(theta));
  const wSeg = detail === 0 ? 8 : detail === 1 ? 16 : 26;
  const hSeg = detail === 0 ? 6 : detail === 1 ? 10 : 16;
  const g = new THREE.SphereGeometry(radius, wSeg, hSeg, Math.PI / 2 - spread / 2, spread, 0, theta);
  const positions = g.getAttribute("position");
  const colors = new Float32Array(positions.count * 3);
  const crown = haze("#f7f1e5", 0.08);
  const mid = haze("#e4d8c5", 0.14);
  const warmBase = haze("#caa47a", 0.18);
  const c = new THREE.Color();
  for (let iy = 0, i = 0; iy <= hSeg; iy++) for (let ix = 0; ix <= wSeg; ix++, i++) {
    const slope = iy / hSeg;
    const sweep = (1 - slope) ** 2;
    const ribPhase = Math.sin((ix / wSeg) * Math.PI * (detail >= 2 ? 12 : 6));
    const ribRelief = detail > 0 ? ribPhase * height * 0.008 * (1 - slope * 0.4) : 0;
    positions.setX(i, positions.getX(i) + height * 0.44 * sweep);
    positions.setY(i, positions.getY(i) + height * 0.11 * sweep * (1 - slope));
    positions.setZ(i, positions.getZ(i) - height * 0.22 * sweep + ribRelief);
    const seam = ix === 0 || ix === wSeg;
    // Warm amber uplight fades gently up the cream-white glossy ceramic sails.
    c.copy(crown).lerp(mid, smooth(0.15, 0.72, slope)).lerp(warmBase, smooth(0.65, 1.0, slope) * 0.75);
    // Cool occlusion between the ceramic ribs keeps neighbouring vaults legible at dusk.
    c.lerp(new THREE.Color("#546176"), .42 * slope + .17 * ix / wSeg);
    c.multiplyScalar(seam ? .46 : detail > 0 && ix % 2 === 1 ? .72 : .94);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  g.translate(0, -radius * Math.cos(theta), -radius * Math.sin(theta) * 0.5);
  g.rotateY(yaw);
  g.translate(x, baseY, z);
  bag.add(g, null);
}

/** Vaulted bronze-mullioned glass chevron foyer under the Opera House shells (replaces flat brown boxes). */
function addOperaGlassVault(bag: Bag, glow: Bag, cx: number, cz: number, width: number, height: number, baseY: number, detail: number) {
  const bronze = haze("#463932", 0.22);
  const warmGlass = new THREE.Color("#e8b972");
  const deepGlass = new THREE.Color("#a87440");
  const bays = detail === 0 ? 5 : 9;
  for (let i = 0; i < bays; i++) {
    const u = (i + 0.5) / bays;
    const arch = Math.sin(u * Math.PI);
    const bayH = height * (0.45 + 0.58 * arch);
    const bx = cx - width / 2 + u * width;
    const bw = width / bays;
    const tone = i % 3 === 1 ? deepGlass : warmGlass.clone().multiplyScalar(0.72 + 0.22 * arch);
    glow.box([bw - 0.34, bayH, 0.35], [bx, baseY + bayH / 2, cz], tone);
    // Slender bronze vertical mullion & chevron ribs
    bag.box([0.28, bayH + 0.3, 0.75], [bx - bw / 2, baseY + bayH / 2, cz + 0.16], bronze);
    if (detail > 0) {
      bag.box([bw, 0.22, 0.6], [bx, baseY + bayH * 0.55, cz + 0.22], bronze);
    }
  }
  bag.box([width + 0.6, 0.45, 1.1], [cx, baseY + 0.22, cz + 0.2], bronze);
}

function buildOpera(bag: Bag, glow: Bag, detail: number) {
  const sandstone = haze("#9a8066", 0.2);
  const masonry = haze("#5e4d40", 0.26);
  const podiumTrim = haze("#b79b7c", 0.18);
  const stepGlow = new THREE.Color("#e8be7d");
  const podiumTop = 6.2;

  // Bennelong Point broad granite seawall & podium
  bag.box([132, 2.8, 118], [-5, -0.75, -18], masonry);
  bag.box([126, podiumTop, 110], [-5, podiumTop / 2 - 0.15, -18], sandstone);
  bag.box([126.8, 0.62, 111], [-5, podiumTop - 0.3, -18], podiumTrim);
  // Subtle perimeter uplight wash along the waterfront edge of the podium
  glow.box([118, 0.22, 0.35], [-5, podiumTop - 0.55, 37.2], stepGlow.clone().multiplyScalar(0.65));

  // Iconic Monumental Steps with recessed warm tread illumination
  for (let s = 0; s < 9; s++) {
    const sw = 82 - s * 0.9;
    const sy = 0.48 + s * 0.66;
    const sz = 47 - s * 1.85;
    bag.box([sw, 0.66, 4.8], [-10, sy, sz], s % 2 ? sandstone : masonry);
    if (detail > 0 && s % 2 === 0) {
      glow.box([sw - 2, 0.1, 0.16], [-10, sy + 0.28, sz + 2.42], stepGlow.clone().multiplyScalar(0.55));
    }
  }

  // Concert Hall (front-left), Joan Sutherland Theatre (back-left), Bennelong Restaurant (right)
  const shells: Array<[number, number, number, number]> = [
    [-46, 0, 56, 0.05], [-26, -8, 48, -0.04], [-8, -16, 40, 0.06], [9, -24, 31, -0.05],
    [-36, -40, 46, 0.03], [-16, -48, 38, -0.05], [2, -56, 30, 0.05],
    [34, 8, 16.5, 0.1], [45, 14, 12, -0.08],
  ];
  const used = detail === 0 ? [0, 1, 2, 3, 4, 5, 7] : shells.map((_, i) => i);
  for (const i of used) {
    const [x, z, h, yaw] = shells[i];
    addShell(bag, detail, x, z, h, yaw, podiumTop);
  }

  // Vaulted amber-glowing chevron glass foyers nested into the shells
  addOperaGlassVault(bag, glow, -32, 26.5, 42, 11.8, podiumTop, detail);
  addOperaGlassVault(bag, glow, 36, 19.5, 24, 6.8, podiumTop, detail);

  // Foreshore Bennelong promenade bollards
  if (detail > 0) {
    for (let x = -56; x <= 48; x += 13) {
      bag.box([0.55, 2.2, 0.55], [x, podiumTop + 1.1, 35], masonry);
      glow.box([0.65, 0.45, 0.65], [x, podiumTop + 2.25, 35], stepGlow);
    }
  }
}

function member(bag: Bag, p0: [number, number], p1: [number, number], z: number, thick: number, color: THREE.Color) {
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  bag.box([len, thick, thick], [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, z], color, Math.atan2(p1[1] - p0[1], p1[0] - p0[0]));
}

// Sydney Harbour Bridge: authentic steel through-arch, granite Art Deco pylons, warm deck lighting & ruby beacons.
function buildBridge(bag: Bag, glow: Bag, detail: number, cx: number, cz: number) {
  const steel = haze("#57657b", 0.28), steelDark = haze("#394456", 0.32), deckColor = haze("#2f3949", 0.32);
  const granite = haze("#82766a", 0.3), pylonTrim = haze("#a08d76", 0.28);
  const deckGlow = new THREE.Color("#f0c980"), rubyBeacon = new THREE.Color("#e01f44"), archLight = new THREE.Color("#c8d6eb");
  const span = 102, deckY = 19, ribZ = 4.6;
  const lower = (x: number) => 7 + 34 * (1 - (x / (span / 2)) ** 2);
  const depth = (x: number) => 4.2 + 9.2 * (x / (span / 2)) ** 2;
  const panels = detail === 0 ? 16 : 30;
  if (detail > 0) {
    for(let i=0;i<panels;i++){
      const a=span*(i/panels-.5), b=a+span/panels;
      for (const side of [-1,1]) bag.strut([cx+a,lower(a)+depth(a),cz+side*ribZ],[cx+b,lower(b)+depth(b),cz-side*ribZ],.14,steelDark,4);
    }
  }
  const px = (x: number) => x + cx;

  // Roadway deck & approach girders
  bag.box([span + 34, 1.9, 9.8], [cx, deckY, cz], deckColor);
  bag.box([span + 34, 0.22, 8.6], [cx, deckY + 1.0, cz], haze("#181c24", 0.34));
  const parapet = haze("#4f525c", 0.26);
  for (const side of [-1, 1]) {
    bag.box([span + 30, 0.5, 0.3], [cx, deckY + 1.2, cz + side * ribZ], parapet);
    for (let x = -60; x <= 60; x += detail === 0 ? 6 : 3.5) {
      bag.box([0.18, 1.2, 0.16], [cx + x, deckY + 1.65, cz + side * ribZ], steel);
      glow.box([0.5, 0.26, 0.32], [cx + x, deckY + 2.25, cz + side * ribZ], deckGlow);
    }
  }

  // Twin parabolic steel through-arches with cross-trusses and hangers
  for (const side of [-1, 1]) {
    const z = cz + side * ribZ;
    let prev: { x: number; lo: number; up: number } | null = null;
    for (let i = 0; i <= panels; i++) {
      const x = -span / 2 + (span * i) / panels;
      const lo = lower(x), up = lo + depth(x);
      if (prev) {
        member(bag, [px(prev.x), prev.lo], [px(x), lo], z, 1.38, steel);
        member(bag, [px(prev.x), prev.up], [px(x), up], z, 1.68, steel);
        if (detail > 0 || i % 2 === 0) member(bag, [px(prev.x), i % 2 ? prev.lo : prev.up], [px(x), i % 2 ? up : lo], z, 0.5, steelDark);
      }
      if (detail >= 1 && i > 0 && i < panels) {
        if (lo > deckY + 0.5) bag.box([0.46, lo - deckY, 0.46], [px(x), (lo + deckY) / 2, z], steel);
        else if (up < deckY - 0.5) bag.box([0.62, deckY - up, 0.62], [px(x), (up + deckY) / 2, z], steel);
        if (detail >= 2) {
          bag.box([0.52, up - lo, 0.52], [px(x), (up + lo) / 2, z], steel);
          if (i % 4 === 0) glow.box([0.45, 0.24, 0.45], [px(x), up + 0.9, z], archLight.clone().multiplyScalar(0.52));
        }
      }
      prev = { x, lo, up };
    }
  }
  if (detail >= 1) for (let i = 2; i < panels - 1; i += detail >= 2 ? 1 : 3) {
    const x = -span / 2 + (span * i) / panels;
    bag.box([0.62, 0.62, ribZ * 2], [px(x), lower(x) + depth(x), cz], steel);
  }

  // Four stepped Art Deco granite pylons with illuminated lookout arches & ruby beacons
  for (const end of [-1, 1]) for (const side of [-1, 1]) {
    const x = cx + end * (span / 2 + 2.2), z = cz + side * 6.5;
    bag.box([8.8, 4.8, 7.8], [x, 1.6, z], granite);
    bag.box([7.0, 17.2, 6.4], [x, 12.2, z], granite);
    bag.box([6.1, 13.8, 5.8], [x, 26.0, z], granite);
    bag.box([5.45, 5.4, 5.45], [x, 35.4, z], granite);
    for (const [width, y] of [[7.3, 5.1], [7.2, 19.4], [6.5, 31.8], [6.0, 37.5]]) {
      bag.box([width, 0.58, width - 0.2], [x, y, z], pylonTrim);
    }
    for (const dx of [-1.25, 0, 1.25]) {
      bag.box([0.55, 2.75, 0.22], [x + dx, 35.0, z + 2.75], haze("#323640", 0.3));
      glow.box([0.32, 1.85, 0.1], [x + dx, 34.7, z + 2.88], deckGlow.clone().multiplyScalar(0.45));
    }
    // Lower arched portal recess with soft warm floodlight
    glow.box([2.2, 3.6, 0.14], [x, 22.8, z + 3.0], deckGlow.clone().multiplyScalar(0.28));
    bag.box([5.8, 0.62, 5.65], [x, 38.3, z], pylonTrim);
    glow.box([0.55, 0.55, 0.55], [x, 39.2, z], rubyBeacon);
  }
  if (detail >= 2) for (const x of [-62, -42, 42, 62]) bag.box([2.7, deckY + 3, 3.1], [px(x), (deckY - 3) / 2, cz], granite);
}

function buildSkyline(bag: Bag, detail: number) {
  const rng = mulberry32(55);
  const tones = ["#222534", "#2c313f", "#1e273a", "#182032", "#313240"];
  const windows = ["#c2945e", "#e2c08e", "#9eb3d1", "#7e90a8"].map((hex) => new THREE.Color(hex));
  const rubyLight = new THREE.Color("#c82746");
  const goldAccent = new THREE.Color("#e4be76");
  const base = new THREE.Color("#151924");

  bag.box([470, 1.8, 34], [3, -1.03, -258], base);
  bag.box([470, 1.25, 1.3], [3, -0.55, -241.3], haze("#463f4a", 0.38));

  // Circular Quay / The Rocks waterfront warehouses & wharf lights
  for (let i = 0; i < 18; i++) {
    const x = -213 + i * 25;
    const h = 2.8 + rng() * 3.8;
    const width = 13 + rng() * 8;
    const stone = haze(i % 3 === 0 ? "#6c564c" : "#443b46", 0.4);
    bag.box([width, h, 8.4], [x, h / 2 - 0.2, -248], stone);
    bag.box([width + 0.65, 0.36, 8.7], [x, h - 0.07, -248], base);
    for (let w = -2; w <= 2; w++) {
      bag.box([0.9, 0.72, 0.1], [x + w * (width / 6), h * 0.54, -243.76], windows[(i + w + 4) % windows.length]);
    }
  }

  const cluster = (x0: number, x1: number, z: number, hMin: number, hMax: number, step: number, amount: number) => {
    for (let x = x0; x < x1; x += step * (0.85 + rng() * 0.5)) {
      const width = step * (0.7 + rng() * 0.4);
      const height = hMin + rng() * (hMax - hMin);
      const depth = 14 + rng() * 10;
      const bz = z - rng() * 12;
      const body = haze(tones[Math.floor(rng() * tones.length)], amount);
      const crown = body.clone().multiplyScalar(1.22);
      const lobby = 4.2 + rng() * 3;
      bag.box([width + 0.9, lobby, depth + 0.6], [x, lobby / 2 - 1.5, bz], crown);
      bag.box([width, height - lobby, depth], [x, (height + lobby) / 2 - 1.5, bz], body);
      if (height > 32) {
        // Stepped modern Sydney skyscraper crown with architectural cornice illumination
        bag.box([width * 0.72, 2.6, depth * 0.72], [x, height - 0.4, bz], crown);
        bag.box([width * 0.56, 0.34, 0.14], [x, height - 0.2, bz + depth * 0.365], rng() < 0.3 ? rubyLight : goldAccent);
      }
      const occupants = mulberry32(Math.round(x * 100 + bz * 10));
      const columns = detail === 0 ? 2 : 4;
      const horizontalPitch = width / (columns + 1);
      const floorHeight = detail === 0 ? 5.6 : 3.4;
      for (let y = lobby; y < height - 3.1; y += floorHeight) {
        for (let col = 1; col <= columns; col++) {
          if (occupants() > 0.62) continue;
          const tint = windows[Math.floor(occupants() * windows.length)].clone().multiplyScalar(0.46 + 0.54 * occupants());
          bag.box([horizontalPitch * 0.6, 1.15, 0.08], [x - width / 2 + col * horizontalPitch, y, bz + depth / 2 + 0.05], tint);
        }
      }
    }
  };
  cluster(36, 166, -274, 24, 82, 11, 0.32);
  cluster(-210, -95, -262, 12, 36, 9, 0.45);
  cluster(165, 240, -245, 16, 44, 9, 0.44);

  // Iconic Barangaroo-inspired sculptural glass tower on the western CBD waterfront
  const bX = 162, bZ = -256;
  for (let tier = 0; tier < 6; tier++) {
    const t = tier / 5;
    const h = 11.5;
    const w = 13.5 - t * 3.8;
    const d = 10.5 - t * 2.2;
    const g = new THREE.BoxGeometry(w, h, d);
    g.rotateY(t * 0.48);
    g.translate(bX, tier * h + h / 2 - 1, bZ);
    bag.add(g, haze(tier % 2 === 0 ? "#28394e" : "#344861", 0.26));
    bag.box([w * 0.85, 0.28, 0.14], [bX, tier * h + h - 0.8, bZ + d * 0.52], goldAccent.clone().multiplyScalar(0.75));
  }
  bag.box([6.8, 0.5, 6.8], [bX, 68.5, bZ], goldAccent);

  // Iconic Sydney Tower Eye: fluted golden multi-tier turret, observation band, spire & hyperboloid cable net!
  const tx = 112, tz = -259;
  const mast = new THREE.CylinderGeometry(1.05, 1.75, 82, 12);
  mast.translate(tx, 40, tz);
  bag.add(mast, haze("#2c3242", 0.34));
  // Signature criss-cross hyperboloid tension cables surrounding the shaft
  const cableColor = haze("#7e8798", 0.34);
  const cableCount = detail === 0 ? 6 : 12;
  for (let i = 0; i < cableCount; i++) {
    const a0 = (i / cableCount) * Math.PI * 2;
    const a1 = a0 + 0.92;
    const rBase = 5.4, rTop = 4.6;
    bag.strut(
      [tx + Math.cos(a0) * rBase, 6, tz + Math.sin(a0) * rBase],
      [tx + Math.cos(a1) * rTop, 74, tz + Math.sin(a1) * rTop],
      0.13,
      cableColor,
      4
    );
    if (detail > 0) {
      const a2 = a0 - 0.92;
      bag.strut(
        [tx + Math.cos(a0) * rBase, 6, tz + Math.sin(a0) * rBase],
        [tx + Math.cos(a2) * rTop, 74, tz + Math.sin(a2) * rTop],
        0.13,
        cableColor,
        4
      );
    }
  }
  // Golden fluted multi-tier turret
  const lowerTurret = new THREE.CylinderGeometry(5.9, 3.2, 3.6, 20);
  lowerTurret.translate(tx, 76.2, tz);
  bag.add(lowerTurret, haze("#c7a264", 0.16));
  const obsGlass = new THREE.CylinderGeometry(6.15, 5.95, 2.1, 20);
  obsGlass.translate(tx, 79.0, tz);
  bag.add(obsGlass, new THREE.Color("#f0d49c"));
  const upperTurret = new THREE.CylinderGeometry(4.6, 6.0, 2.8, 20);
  upperTurret.translate(tx, 81.4, tz);
  bag.add(upperTurret, haze("#b58f55", 0.18));
  const crownCap = new THREE.CylinderGeometry(2.1, 4.2, 2.2, 16);
  crownCap.translate(tx, 83.8, tz);
  bag.add(crownCap, haze("#d4b274", 0.18));
  const antenna = new THREE.CylinderGeometry(0.18, 0.46, 17, 8);
  antenna.translate(tx, 93, tz);
  bag.add(antenna, haze("#6e7382", 0.24));
  bag.box([0.75, 0.75, 0.75], [tx, 101.8, tz], rubyLight);
}

function buildQuay(masonry: Bag, glow: Bag, detail: number) {
  const edge = layout.harbour.waterZ;
  const darkStone = haze("#25262d", 0.17);
  const sandstone = haze("#746256", 0.15);
  const steel = haze("#343239", 0.14);
  masonry.box([800, 2.3, 1.2], [0, -1.17, edge - 0.4], darkStone);
  masonry.box([95, 0.18, 3.6], [0, 0.035, edge + 1.54], sandstone);
  masonry.box([95, 0.12, 0.58], [0, 0.12, edge - 0.05], darkStone);
  masonry.box([95, 0.052, 0.059], [0, 0.94, edge + 0.18], steel);
  for (let x = -46; x <= 46; x += 2.3) {
    masonry.box([0.058, 0.91, 0.058], [x, 0.485, edge + 0.18], steel);
    masonry.box([0.04, 0.012, 3.3], [x, 0.131, edge + 1.55], darkStone);
    if (detail > 0) {
      masonry.box([0.06, 1.16, 0.07], [x + 0.57, -0.62, edge - 0.7], sandstone);
    }
  }
  for (let x = -42; x <= 42; x += 7) {
    masonry.box([0.21, 0.9, 0.23], [x, 0.47, edge + 2.4], steel);
    glow.box([0.18, 0.11, 0.24], [x, 0.76, edge + 2.4], new THREE.Color("#d9a966"));
  }
}

function buildRidge() {
  const steps = 120, a0 = -1.75, a1 = 1.75;
  const positions: number[] = [], colors: number[] = [], index: number[] = [];
  const top = haze("#141a28", 0.36), bottom = haze("#0d1018", 0.6);
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const taper = smooth(0, 0.12, i / steps) * smooth(0, 0.12, 1 - i / steps);
    const h = (6.4 + 3.4 * Math.sin(a * 7 + 1) + 2.2 * Math.sin(a * 17) + 1.2 * Math.sin(a * 41 + 2)) * taper + 0.4;
    const x = RIDGE_RADIUS * Math.sin(a), z = -RIDGE_RADIUS * Math.cos(a);
    positions.push(x, layout.harbour.waterY + h, z, x, layout.harbour.waterY - 1.5, z);
    colors.push(top.r, top.g, top.b, bottom.r, bottom.g, bottom.b);
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.studioOcclusion = false;
  return { mesh, geometry, material };
}

/** Two classic emerald-and-gold Sydney Harbour ferries + bridge traffic light beads (2 tiny draw calls). */
function buildHarbourLife() {
  const hullBag = createBag();
  const emerald = new THREE.Color("#1c6449");
  const cream = new THREE.Color("#e8dec8");
  const goldBand = new THREE.Color("#d6ad60");
  const warmCabin = new THREE.Color("#ffe09e");
  const darkRoof = new THREE.Color("#1c242b");
  // Classic double-ended Sydney Freshwater/Emerald class ferry (14m long)
  hullBag.box([13.5, 1.35, 3.8], [0, 0.55, 0], emerald);
  hullBag.box([11.8, 0.28, 3.9], [0, 1.3, 0], goldBand);
  hullBag.box([10.4, 1.45, 3.3], [0, 2.1, 0], cream);
  hullBag.box([9.6, 0.72, 3.42], [0, 2.15, 0], warmCabin);
  hullBag.box([6.2, 0.95, 2.5], [0, 3.25, 0], cream);
  hullBag.box([5.4, 0.45, 2.6], [0, 3.3, 0], warmCabin);
  hullBag.box([6.6, 0.2, 2.7], [0, 3.8, 0], darkRoof);
  hullBag.box([0.35, 0.35, 0.35], [6.6, 1.4, 1.7], new THREE.Color("#36e078")); // starboard green
  hullBag.box([0.35, 0.35, 0.35], [6.6, 1.4, -1.7], new THREE.Color("#e82e46")); // port red
  const ferryGeo = hullBag.build()!;
  hullBag.dispose();
  const ferryMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false });
  const ferries = new THREE.InstancedMesh(ferryGeo, ferryMat, 2);
  ferries.userData.studioOcclusion = false;
  ferries.frustumCulled = false;

  // Bridge deck traffic beads (warm headlights + ruby taillights gliding across Sydney Harbour Bridge)
  const beadCount = 12;
  const beadGeo = new THREE.BoxGeometry(1.15, 0.45, 0.65);
  const beadMat = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false });
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, beadCount);
  beads.userData.studioOcclusion = false;
  beads.frustumCulled = false;
  const c = new THREE.Color();
  for (let i = 0; i < beadCount; i++) {
    beads.setColorAt(i, c.set(i % 2 === 0 ? "#ffe5b0" : "#e32445"));
  }
  if (beads.instanceColor) beads.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();
  const update = (time: number) => {
    // Ferry 1: westbound across mid-harbour in front of Opera House & Bridge
    const f1x = ((time * 2.4 + 45) % 210) - 105;
    dummy.position.set(f1x, layout.harbour.waterY + 0.05 + Math.sin(time * 1.4) * 0.08, -78 + Math.sin(time * 0.12) * 5);
    dummy.rotation.set(Math.sin(time * 1.2) * 0.015, 0, Math.cos(time * 0.9) * 0.02);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    ferries.setMatrixAt(0, dummy.matrix);

    // Ferry 2: eastbound deeper in the harbour near Circular Quay
    const f2x = 115 - ((time * 1.9 + 120) % 230);
    dummy.position.set(f2x, layout.harbour.waterY + 0.05 + Math.cos(time * 1.3) * 0.07, -116);
    dummy.rotation.set(Math.cos(time * 1.1) * 0.015, Math.PI, Math.sin(time * 0.8) * 0.018);
    dummy.scale.setScalar(1.05);
    dummy.updateMatrix();
    ferries.setMatrixAt(1, dummy.matrix);
    ferries.instanceMatrix.needsUpdate = true;

    // Harbour Bridge crossing traffic (bridge world origin: x=48, z=-175, scale=1.2, deckY=19*1.2=22.8)
    const bridgeDeckY = 19 * 1.2 + 1.5;
    for (let i = 0; i < beadCount; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const offset = ((time * (11 + (i % 3) * 2.5) + i * 19) % 130) - 65;
      dummy.position.set(48 + offset * dir, bridgeDeckY, -175 + dir * 2.2);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      beads.setMatrixAt(i, dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
  };

  return {
    meshes: [ferries, beads],
    disposables: [ferryGeo, ferryMat, ferries, beadGeo, beadMat, beads],
    update,
  };
}

/**
 * Nocturnal Sydney harbour panorama: atmospheric sky dome, seeded stars, multi-wave water with
 * gold/ruby reflections, sculpted Opera House sails + glass chevron foyers, steel Harbour Bridge with
 * traffic & beacons, Sydney Tower Eye with hyperboloid cables, CBD skyline and animated ferries.
 * All meshes opt out of interior hotspot occlusion raycasting (`studioOcclusion: false`).
 */
export type HarbourLight = "day" | "golden" | "dusk" | "night";
const palette = {
  day: ["#d6e4ed", "#5797c0", "#145068", "#80bada"],
  golden: ["#ffc17e", "#475f89", "#162c3b", "#d8915b"],
  dusk: ["#543444", "#172947", "#060e18", "#354663"],
  night: ["#181e31", "#040816", "#030813", "#142238"],
} as const;

export function Landmarks({ lighting }: { lighting: HarbourLight }) {
  const applyLight = useRef<(mode: HarbourLight) => void>(() => {});
  const { scheduler, quality } = useSceneClock();
  const invalidate = useThree((state) => state.invalidate);
  const holder = useRef<THREE.Group>(null);

  useEffect(() => {
    const parent = holder.current;
    if (!parent) return;
    const detail = quality.landmarkDetail;
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { geometry: THREE.BufferGeometry; material: THREE.Material; mesh: THREE.Object3D }>(part: T) => {
      parent.add(part.mesh);
      disposables.push(part.geometry, part.material);
      return part;
    };
    const sky = track(buildSky());
    const stars = track(buildStars(detail));
    track(buildRidge());
    const water = track(buildWater());
    // Recolour the dome in place. Never rebuild the skyline or restart the ferry clock.
    const colors = sky.geometry.getAttribute("color");
    const original = colors.array.slice();
    const positions = sky.geometry.getAttribute("position");
    applyLight.current = (mode) => {
      const [horizon, zenith, deep, reflection] = palette[mode];
      const top = new THREE.Color(zenith);
      const haze = new THREE.Color(horizon);
      const tint = new THREE.Color();
      colors.array.set(original);
      if (mode !== "dusk") {
        for (let i = 0; i < colors.count; i++) {
          const elevation = Math.max(0, positions.getY(i) / SKY_RADIUS);
          tint.copy(haze).lerp(top, smooth(0, .48, elevation));
          colors.setXYZ(i, tint.r, tint.g, tint.b);
        }
      }
      const cloud = new THREE.Color(mode === "golden" ? "#ffe1bf" : mode === "day" ? "#ffffff" : "#98829a");
      for (let i=0; i<colors.count; i++) {
        const x = positions.getX(i)/SKY_RADIUS, y = positions.getY(i)/SKY_RADIUS;
        const band = Math.sin(39*y + 3*x + Math.sin(8*x)) + .52*Math.sin(61*y - 7*x);
        const opacity = smooth(.35,1.5,band)*smooth(.02,.14,y)*(1-smooth(.24,.48,y));
        tint.fromBufferAttribute(colors,i).lerp(cloud, opacity*(mode === "night" ? .035 : .23));
        colors.setXYZ(i,tint.r,tint.g,tint.b);
      }
      colors.needsUpdate = true;
      sky.vapour.value.set(mode === "night" ? "#283453" : mode === "dusk" ? "#b48790" : mode === "day" ? "#fffafa" : "#ffcb99");
      stars.mesh.visible = mode === "night" || mode === "dusk";
      water.material.uniforms.uDeep.value.set(deep);
      water.material.uniforms.uSky.value.set(reflection);
      invalidate();
    };

    const lit = createBag();
    const flat = createBag();
    lit.setOrigin(...OPERA_AT, .68);
    flat.setOrigin(...OPERA_AT, .68);
    buildOpera(lit, flat, detail);
    lit.setOrigin(48, 0, -175, 1.2);
    flat.setOrigin(48, 0, -175, 1.2);
    buildBridge(lit, flat, detail, 0, 0);
    lit.setOrigin(0, 0, 0);
    flat.setOrigin(0, 0, 0);
    buildQuay(lit, flat, detail);
    // Keep the CBD in its own batch. Daylight haze changes the tower faces
    // without lifting the blacks on the bridge or the Opera House.
    const city = createBag();
    buildSkyline(city, detail);
    const skyline = city.build();
    city.dispose();
    if (skyline) {
      const material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false });
      const mesh = new THREE.Mesh(skyline, material);
      mesh.userData.studioOcclusion = false;
      parent.add(mesh);
      disposables.push(skyline, material);
      const colour = skyline.getAttribute("color");
      const vertices = skyline.getAttribute("position");
      const baseline = colour.array.slice();
      const skyLight = applyLight.current;
      applyLight.current = (mode) => {
        skyLight(mode);
        const mist = new THREE.Color({ day:"#b7cee1", golden:"#edac88", dusk:"#6275a0", night:"#121933" }[mode]);
        const strength = { day:.46, golden:.24, dusk:.095, night:.035 }[mode];
        const tint = new THREE.Color();
        for (let i=0; i<colour.count; i++) {
          tint.fromArray(baseline, i*3);
          const depth = smooth(230,305,-vertices.getZ(i));
          const windowLit = Math.max(tint.r,tint.g,tint.b) > .16;
          if (windowLit && mode === "day") tint.multiplyScalar(.32);
          if (!windowLit && mode === "night") tint.multiplyScalar(.42);
          tint.lerp(mist, strength*(.35+.65*depth));
          colour.setXYZ(i,tint.r,tint.g,tint.b);
        }
        colour.needsUpdate = true;
      };
    }
    const litGeometry = lit.build(), flatGeometry = flat.build();
    if (litGeometry) {
      const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
      const mesh = new THREE.Mesh(litGeometry, material);
      mesh.userData.studioOcclusion = false;
      parent.add(mesh);
      disposables.push(litGeometry, material);
    }
    if (flatGeometry) {
      const material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false });
      const mesh = new THREE.Mesh(flatGeometry, material);
      mesh.userData.studioOcclusion = false;
      parent.add(mesh);
      disposables.push(flatGeometry, material);
    }
    lit.dispose(); flat.dispose();

    const life = buildHarbourLife();
    parent.add(...life.meshes);
    disposables.push(...life.disposables);

    water.update(scheduler.time);
    life.update(scheduler.time);
    invalidate();
    const stop = scheduler.add("landmarks-water", (_dt, time) => {
      sky.drift.value = time*.009;
      water.update(time);
      life.update(time);
    }, detail === 0 ? 0.07 : 0);
    return () => {
      stop();
      parent.clear();
      disposeAfterNextFrames(disposables);
    };
  }, [scheduler, quality.landmarkDetail, invalidate]);

  useEffect(() => {
    applyLight.current(lighting);
  }, [lighting, scheduler, quality.landmarkDetail, invalidate]);
  return <group ref={holder} />;
}
