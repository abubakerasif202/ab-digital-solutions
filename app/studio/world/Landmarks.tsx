"use client";

import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { useSceneClock } from "./SceneClock";
import { layout } from "./world-layout";
import { mulberry32 } from "./sim/rng";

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
    build() { return list.length ? mergeGeometries(list) : null; },
    dispose() { list.forEach((g) => g.dispose()); list.length = 0; },
  };
}

function buildSky() {
  const geometry = new THREE.SphereGeometry(SKY_RADIUS, 48, 40);
  const stops: Array<[number, THREE.Color]> = [
    [-1, new THREE.Color(skyFog)],
    [-0.04, new THREE.Color("#141522")],
    [0, new THREE.Color("#2a1921")],
    [0.08, new THREE.Color("#1d1724")],
    [0.24, new THREE.Color("#101421")],
    [0.55, new THREE.Color("#090b13")],
    [1, new THREE.Color("#05060a")],
  ];
  const horizonGlow = new THREE.Color("#c9814b");
  const rubyWash = new THREE.Color("#8a152c");
  const sun = new THREE.Vector3(0.28, 0.08, -0.96).normalize();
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
    const horizonBand = 1 - smooth(0, 0.32, Math.abs(dir.y));
    color.lerp(horizonGlow, Math.pow(Math.max(0, dir.dot(sun)), 5) * 0.24 * horizonBand);
    color.lerp(rubyWash, Math.pow(Math.max(0, -dir.z), 3) * 0.14 * horizonBand);
    colors.set([color.r, color.g, color.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  return { mesh, geometry, material };
}

function buildStars(detail: number) {
  const count = detail >= 2 ? 220 : detail === 1 ? 140 : 80;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const rng = mulberry32(1932);
  const warm = new THREE.Color("#f3e0b8");
  const cool = new THREE.Color("#b7cae6");
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(0.14 + rng() * 0.84);
    const r = SKY_RADIUS - 6;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    c.copy(cool).lerp(warm, rng()).multiplyScalar(0.35 + rng() * 0.55);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.78, fog: false, depthWrite: false, toneMapped: false });
  const points = new THREE.Points(geometry, material);
  points.renderOrder = -999;
  points.frustumCulled = false;
  return { mesh: points, geometry, material };
}

function buildWater() {
  const geometry = new THREE.PlaneGeometry(660, 290);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, layout.harbour.waterY, layout.harbour.waterZ - 145);
  const time = { value: 0 };
  // Intersect the reflection ray with planes at the landmark light positions. These are
  // analytic light envelopes, so the water needs no reflection camera or render target.
  const material = new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      uTime: time,
      uDeep: { value: new THREE.Color("#07101a") },
      uSky: { value: new THREE.Color("#363347") },
      uGold: { value: new THREE.Color("#dc9a4a") },
      uRuby: { value: new THREE.Color("#ad2d45") },
      uOpal: { value: new THREE.Color("#ead8b3") },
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
      uniform vec3 uDeep, uSky, uGold, uRuby, uOpal;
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
        // Three independent wave directions keep the highlight breakup irregular.
        float a = cos(dot(p, vec2(0.38, 1.41)) + uTime * 1.7);
        float b = cos(dot(p, vec2(-0.59, 2.1)) - uTime * 1.15);
        float c = cos(dot(p, vec2(0.21, 0.57)) + uTime * 0.82);
        float fine = 1.0 - smoothstep(25.0, 155.0, distanceFromCamera);
        vec3 normal = normalize(vec3((a * 0.006 - b * 0.007) * fine + c * 0.014,
          1.0, (a * 0.024 + b * 0.019) * fine + c * 0.031));
        vec3 eye = normalize(cameraPosition - vWorld);
        vec3 ray = reflect(-eye, normal);
        float horizon = clamp(1.0 - abs(ray.y), 0.0, 1.0);
        float fresnel = 0.05 + 0.63 * pow(clamp(1.0 - dot(normal, eye), 0.0, 1.0), 4.0);
        vec3 color = mix(uDeep, uSky, 0.14 + fresnel * horizon);

        vec2 opera = projectLight(ray, -150.0);
        vec2 bridge = projectLight(ray, -175.0);
        vec2 city = projectLight(ray, -261.0);
        float facingShore = smoothstep(0.12, 0.6, -ray.z);
        float glint = clamp(0.64 + (a + c) * 0.14 + b * 0.07, 0.0, 1.0);
        vec3 shore = uOpal * envelope(opera, vec2(-50.0, 13.0), vec2(20.0, 18.0)) * 0.74;
        shore += uGold * envelope(bridge, vec2(42.0, 22.0), vec2(64.0, 3.9)) * 0.75;
        shore += uRuby * envelope(bridge, vec2(72.0, 20.0), vec2(35.0, 13.0)) * 0.72;
        shore += uGold * envelope(city, vec2(146.0, 19.0), vec2(83.0, 21.0)) * 0.44;
        color += shore * facingShore * glint * (0.22 + 0.78 * fresnel);
        color += uSky * pow(max(0.0, c), 6.0) * fine * 0.11;
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  return { mesh, geometry, material, update: (seconds: number) => { time.value = seconds; } };
}

// Opera-house-like shells: warmly uplit champagne sandstone against the night harbour.
function addShell(bag: Bag, detail: number, x: number, z: number, height: number, yaw: number, baseY: number) {
  const theta = 1.3, spread = 0.78;
  const radius = height / (1 - Math.cos(theta));
  const wSeg = detail === 0 ? 6 : detail === 1 ? 14 : 24, hSeg = detail === 0 ? 5 : detail === 1 ? 8 : 14;
  const g = new THREE.SphereGeometry(radius, wSeg, hSeg, Math.PI / 2 - spread / 2, spread, 0, theta);
  const positions = g.getAttribute("position");
  const colors = new Float32Array(positions.count * 3);
  const top = haze("#f0ece4", 0.13), bottom = haze("#aaa6a1", 0.23), c = new THREE.Color();
  for (let iy = 0, i = 0; iy <= hSeg; iy++) for (let ix = 0; ix <= wSeg; ix++, i++) {
    const slope = iy / hSeg;
    const sweep = (1 - slope) ** 2;
    positions.setX(i, positions.getX(i) + height * 0.43 * sweep);
    positions.setY(i, positions.getY(i) + height * 0.1 * sweep * (1 - slope));
    positions.setZ(i, positions.getZ(i) - height * 0.21 * sweep);
    const seam = ix === 0 || ix === wSeg;
    c.copy(top).lerp(bottom, slope ** 2.4);
    // Alternating ribs and tile tones read as a continuous ceramic surface at harbour distance.
    c.multiplyScalar(seam ? 0.73 : detail > 0 && ix % 2 === 1 ? 0.86 : 1);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  g.translate(0, -radius * Math.cos(theta), -radius * Math.sin(theta) * 0.5);
  g.rotateY(yaw);
  g.translate(x, baseY, z);
  bag.add(g, null);
}

function buildOpera(bag: Bag, glow: Bag, detail: number) {
  const sandstone = haze("#8b7058", 0.24), foyerGlow = new THREE.Color("#c99d63");
  const masonry = haze("#554539", 0.31);
  const podiumTop = 6;
  bag.box([126, 2.5, 112], [-5, -0.7, -18], masonry);
  bag.box([122, podiumTop, 108], [-5, podiumTop / 2 - 0.2, -18], sandstone);
  bag.box([122.5, 0.58, 109], [-5, podiumTop - 0.35, -18], haze("#9a8368", 0.25));
  for (let s = 0; s < 8; s++) {
    bag.box([80 - s * 0.8, 0.72, 5.2], [-10, 0.56 + s * 0.72, 46 - s * 1.9], s % 2 ? sandstone : masonry);
  }
  const shells: Array<[number, number, number, number]> = [
    [-46, 0, 54, 0.05], [-27, -8, 47, -0.04], [-9, -16, 39, 0.06], [8, -24, 30, -0.05], // concert hall
    [-36, -40, 44, 0.03], [-17, -48, 37, -0.05], [1, -56, 29, 0.05], // opera theatre, behind
    [34, 8, 15, 0.1], [44, 14, 11, -0.08], // restaurant shells
  ];
  const count = detail === 0 ? 7 : shells.length;
  const used = detail === 0 ? [0, 1, 2, 3, 4, 5, 7] : shells.map((_, i) => i);
  for (const i of used.slice(0, count)) { const [x, z, h, yaw] = shells[i]; addShell(bag, detail, x, z, h, yaw, podiumTop); }
  const foyers = [
    { x: -30, z: 28, w: 41, h: 7.8 },
    { x: 26, z: 20, w: 27, h: 5.6 },
  ];
  for (const { x, z, w, h } of foyers) {
    bag.box([w + 1.1, h + 0.65, 2.3], [x, podiumTop + h / 2, z - 0.5], masonry);
    const bays = detail === 0 ? 6 : 11;
    const bayWidth = w / bays;
    for (let i = 0; i < bays; i++) {
      const glass = i % 4 === 1 ? haze("#554f53", 0.1) : foyerGlow.clone().multiplyScalar(0.65 + (i % 3) * 0.13);
      glow.box([bayWidth - 0.42, h * 0.73, 0.2], [x - w / 2 + (i + 0.5) * bayWidth, podiumTop + h * 0.51, z + 0.72], glass);
    }
    bag.box([w, 0.32, 1], [x, podiumTop + h * 0.53, z + 0.96], masonry);
  }
}

function member(bag: Bag, p0: [number, number], p1: [number, number], z: number, thick: number, color: THREE.Color) {
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  bag.box([len, thick, thick], [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, z], color, Math.atan2(p1[1] - p0[1], p1[0] - p0[0]));
}

// Steel through-arch bridge: dark steel silhouette with gilt deck lights and ruby pylon beacons.
function buildBridge(bag: Bag, glow: Bag, detail: number, cx: number, cz: number) {
  const steel = haze("#515d70", 0.32), deckColor = haze("#323d4e", 0.34), granite = haze("#786e63", 0.34);
  const deckGlow = new THREE.Color("#e8c37a"), rubyBeacon = new THREE.Color("#d91e3e");
  const span = 100, deckY = 19, ribZ = 4.5;
  const lower = (x: number) => 7 + 33 * (1 - (x / (span / 2)) ** 2);
  const depth = (x: number) => 4 + 9 * (x / (span / 2)) ** 2;
  const panels = detail === 0 ? 14 : 28;
  const px = (x: number) => x + cx;
  bag.box([span + 24, 1.8, 9.5], [cx, deckY, cz], deckColor);
  bag.box([span + 24, 0.2, 8.4], [cx, deckY + 0.95, cz], haze("#1b1f27", 0.35));
  const parapet = haze("#4b4b51", 0.28);
  for (const side of [-1, 1]) {
    bag.box([span + 22, 0.45, 0.27], [cx, deckY + 1.15, cz + side * ribZ], parapet);
    for (let x = -58; x <= 58; x += detail === 0 ? 6 : 4) {
      bag.box([0.19, 1.15, 0.16], [cx + x, deckY + 1.6, cz + side * ribZ], steel);
      glow.box([0.46, 0.25, 0.3], [cx + x, deckY + 2.18, cz + side * ribZ], deckGlow);
    }
  }
  for (const side of [-1, 1]) {
    const z = cz + side * ribZ;
    let prev: { x: number; lo: number; up: number } | null = null;
    for (let i = 0; i <= panels; i++) {
      const x = -span / 2 + (span * i) / panels;
      const lo = lower(x), up = lo + depth(x);
      if (prev) {
        member(bag, [px(prev.x), prev.lo], [px(x), lo], z, 1.3, steel);
        member(bag, [px(prev.x), prev.up], [px(x), up], z, 1.6, steel);
        if (detail > 0 || i % 2 === 0) member(bag, [px(prev.x), i % 2 ? prev.lo : prev.up], [px(x), i % 2 ? up : lo], z, 0.48, parapet);
      }
      if (detail >= 1 && i > 0 && i < panels) {
        // Hangers below the arch, or posts when the deck sits inside the truss.
        if (lo > deckY + 0.5) bag.box([0.45, lo - deckY, 0.45], [px(x), (lo + deckY) / 2, z], steel);
        else if (up < deckY - 0.5) bag.box([0.6, deckY - up, 0.6], [px(x), (up + deckY) / 2, z], steel);
        if (detail >= 2) bag.box([0.5, up - lo, 0.5], [px(x), (up + lo) / 2, z], steel);
      }
      prev = { x, lo, up };
    }
  }
  if (detail >= 1) for (let i = 2; i < panels - 1; i += detail >= 2 ? 1 : 3) {
    const x = -span / 2 + (span * i) / panels;
    bag.box([0.6, 0.6, ribZ * 2], [px(x), lower(x) + depth(x), cz], steel); // top lateral bracing
  }
  for (const end of [-1, 1]) for (const side of [-1, 1]) {
    const x = cx + end * (span / 2 + 2), z = cz + side * 6.5;
    const pylonTrim = haze("#8f7c65", 0.34);
    bag.box([8.4, 4.6, 7.6], [x, 1.5, z], granite);
    bag.box([6.8, 17, 6.3], [x, 12.1, z], granite);
    bag.box([6, 13.5, 5.7], [x, 25.8, z], granite);
    bag.box([5.35, 5.2, 5.35], [x, 35.1, z], granite);
    for (const [width, y] of [[7.1, 5], [7.08, 19.3], [6.35, 31.6], [5.85, 37.25]]) {
      bag.box([width, 0.56, width - 0.22], [x, y, z], pylonTrim);
    }
    for (const dx of [-1.23, 0, 1.23]) {
      bag.box([0.52, 2.65, 0.2], [x + dx, 34.8, z + 2.72], haze("#333741", 0.34));
      glow.box([0.28, 1.65, 0.08], [x + dx, 34.5, z + 2.84], deckGlow.clone().multiplyScalar(0.27));
    }
    bag.box([5.65, 0.6, 5.52], [x, 38, z], pylonTrim);
    glow.box([0.48, 0.48, 0.48], [x, 38.8, z], rubyBeacon);
  }
  if (detail >= 2) for (const x of [-58, -40, 40, 58]) bag.box([2.6, deckY + 3, 3], [px(x), (deckY - 3) / 2, cz], granite); // approach piers
}

function buildSkyline(bag: Bag, detail: number) {
  const rng = mulberry32(55);
  const tones = ["#222432", "#2c303b", "#202739", "#191f2f", "#33323d"];
  const windows = ["#b48957", "#d5b58a", "#95a6c1", "#7b899a"].map((hex) => new THREE.Color(hex));
  const rubyLight = new THREE.Color("#b02e43");
  const base = new THREE.Color("#161923");
  bag.box([460, 1.8, 32], [3, -1.03, -258], base);
  bag.box([460, 1.25, 1.2], [3, -0.55, -241.3], haze("#403944", 0.4));
  // Waterfront warehouses give the CBD a readable, continuous land edge behind the bridge.
  for (let i = 0; i < 18; i++) {
    const x = -213 + i * 25;
    const h = 2.6 + rng() * 3.7;
    const width = 13 + rng() * 8;
    const stone = haze(i % 3 === 0 ? "#645048" : "#423944", 0.44);
    bag.box([width, h, 8.4], [x, h / 2 - 0.2, -248], stone);
    bag.box([width + 0.65, 0.35, 8.7], [x, h - 0.07, -248], base);
    for (let w = -2; w <= 2; w++) {
      bag.box([0.82, 0.68, 0.09], [x + w * (width / 6), h * 0.54, -243.78], windows[(i + w + 4) % windows.length]);
    }
  }
  const cluster = (x0: number, x1: number, z: number, hMin: number, hMax: number, step: number, amount: number) => {
    for (let x = x0; x < x1; x += step * (0.85 + rng() * 0.5)) {
      const width = step * (0.7 + rng() * 0.4);
      const height = hMin + rng() * (hMax - hMin);
      const depth = 14 + rng() * 10;
      const bz = z - rng() * 12;
      const body = haze(tones[Math.floor(rng() * tones.length)], amount);
      const crown = body.clone().multiplyScalar(1.18);
      const lobby = 4 + rng() * 3;
      bag.box([width + 0.85, lobby, depth + 0.6], [x, lobby / 2 - 1.5, bz], crown);
      bag.box([width, height - lobby, depth], [x, (height + lobby) / 2 - 1.5, bz], body);
      if (height > 32) {
        bag.box([width * 0.71, 2.1, depth * 0.71], [x, height - 0.7, bz], crown);
        bag.box([width * 0.5, 0.28, 0.1], [x, height - 0.7, bz + depth * 0.356], rng() < 0.25 ? rubyLight : windows[0]);
      }
      // Window detail changes without consuming the random sequence used to position buildings.
      const occupants = mulberry32(Math.round(x * 100 + bz * 10));
      const columns = detail === 0 ? 2 : 4;
      const horizontalPitch = width / (columns + 1);
      const floorHeight = detail === 0 ? 5.8 : 3.6;
      for (let y = lobby; y < height - 3.1; y += floorHeight) {
        for (let col = 1; col <= columns; col++) {
          if (occupants() > 0.61) continue;
          const tint = windows[Math.floor(occupants() * windows.length)].clone().multiplyScalar(0.42 + 0.52 * occupants());
          bag.box([horizontalPitch * 0.58, 1.1, 0.07], [x - width / 2 + col * horizontalPitch, y, bz + depth / 2 + 0.04], tint);
        }
      }
    }
  };
  cluster(36, 166, -274, 22, 77, 11, 0.34);
  cluster(-210, -95, -262, 12, 34, 9, 0.48);
  cluster(165, 240, -245, 14, 40, 9, 0.46);
  // A slim observation tower among the distant blocks with golden/ruby crown rings.
  const mast = new THREE.CylinderGeometry(0.9, 1.6, 83, 8);
  mast.translate(112, 40, -259);
  bag.add(mast, haze("#262b38", 0.4));
  const pod = new THREE.CylinderGeometry(5.3, 3.3, 5.6, 14);
  pod.translate(112, 79, -259);
  bag.add(pod, haze("#8d785b", 0.22));
  const ring = new THREE.CylinderGeometry(5.35, 5.2, 1.3, 14);
  ring.translate(112, 80.75, -259);
  bag.add(ring, windows[1]);
  const antenna = new THREE.CylinderGeometry(0.22, 0.42, 15, 6);
  antenna.translate(112, 89, -259);
  bag.add(antenna, haze("#5a5d69", 0.28));
  bag.box([0.68, 0.68, 0.68], [112, 96.7, -259], rubyLight);
}

function buildQuay(masonry: Bag, glow: Bag, detail: number) {
  const edge = layout.harbour.waterZ;
  const darkStone = haze("#25262d", 0.17);
  const sandstone = haze("#67584f", 0.16);
  const steel = haze("#343239", 0.14);
  masonry.box([800, 2.3, 1.2], [0, -1.17, edge - 0.4], darkStone);
  masonry.box([95, 0.18, 3.6], [0, 0.035, edge + 1.54], sandstone);
  masonry.box([95, 0.12, 0.58], [0, 0.12, edge - 0.05], darkStone);
  masonry.box([95, 0.052, 0.059], [0, 0.94, edge + 0.18], steel);
  for (let x = -46; x <= 46; x += 2.3) {
    masonry.box([0.058, 0.91, 0.058], [x, 0.485, edge + 0.18], steel);
    masonry.box([0.04, 0.012, 3.3], [x, 0.131, edge + 1.55], darkStone);
    if (detail > 0) {
      masonry.box([0.06, 1.16, 0.07], [x + 0.57, -0.62, edge - 0.7], sandstone); // seawall joints
    }
  }
  for (let x = -42; x <= 42; x += 7) {
    masonry.box([0.21, 0.9, 0.23], [x, 0.47, edge + 2.4], steel);
    glow.box([0.18, 0.093, 0.24], [x, 0.76, edge + 2.4], new THREE.Color("#bc9156"));
  }
}

function buildRidge() {
  const steps = 120, a0 = -1.75, a1 = 1.75;
  const positions: number[] = [], colors: number[] = [], index: number[] = [];
  const top = haze("#121722", 0.38), bottom = haze("#0d1018", 0.6);
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const taper = smooth(0, 0.12, i / steps) * smooth(0, 0.12, 1 - i / steps);
    const h = (6 + 3.2 * Math.sin(a * 7 + 1) + 2.2 * Math.sin(a * 17) + 1.2 * Math.sin(a * 41 + 2)) * taper + 0.4;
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
  return { mesh: new THREE.Mesh(geometry, material), geometry, material };
}

/**
 * Stylised nocturnal Sydney harbour backdrop: night sky dome, seeded stars, calm water with
 * gold/ruby reflections, uplit opera shells, steel arch bridge with beacons, skyline lights and far shore.
 * Everything is `fog: false` with haze baked into the colours, so `scene.fog` cannot erase it.
 * Requires `camera.far >= landmarkFarClip` (420). Draw calls: sky, stars, ridge, water, lit landmarks, flat skyline/beacons = 6.
 */
export function Landmarks() {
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
    track(buildSky());
    track(buildStars(detail));
    track(buildRidge());
    const water = track(buildWater());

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
    buildSkyline(flat, detail);
    const litGeometry = lit.build(), flatGeometry = flat.build();
    if (litGeometry) {
      const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
      parent.add(new THREE.Mesh(litGeometry, material));
      disposables.push(litGeometry, material);
    }
    if (flatGeometry) {
      const material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false });
      parent.add(new THREE.Mesh(flatGeometry, material));
      disposables.push(flatGeometry, material);
    }
    lit.dispose(); flat.dispose();
    water.update(scheduler.time);
    invalidate();
    const stop = scheduler.add("landmarks-water", (_dt, time) => water.update(time), detail === 0 ? 0.07 : 0);
    return () => {
      stop();
      parent.clear();
      for (const item of disposables) item.dispose();
    };
  }, [scheduler, quality.landmarkDetail, invalidate]);

  return <group ref={holder} />;
}
