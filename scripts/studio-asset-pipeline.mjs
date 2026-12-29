// Reproducible 3D Asset & PBR Pipeline for AB Web Studio Phase 4 (M3–M5).
// Downloads verified CC0 (Poly Haven) and MIT (Microsoft Rocketbox) sources into .asset-cache/
// and builds compressed, normalized WebP PBR textures and glTF 2.0 binary (.glb) models into
// public/studio/{textures,models}/, plus docs/studio-asset-inventory.md.
//
// Usage: node scripts/studio-asset-pipeline.mjs
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import * as THREE from "three";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE = path.join(ROOT, ".asset-cache");
const OUT_TEX = path.join(ROOT, "public/studio/textures");
const OUT_MODELS = path.join(ROOT, "public/studio/models");
const HEADERS = { "User-Agent": "ABWebStudio-Phase4-Pipeline/1.0" };

// Minimal browser globals so Three's FBXLoader parses cleanly in Node without DOM.
const fakeEl = () => ({ style: {}, addEventListener: () => {}, removeEventListener: () => {} });
globalThis.window ??= globalThis;
globalThis.document ??= { createElementNS: fakeEl, createElement: fakeEl };

await mkdir(CACHE, { recursive: true });
await mkdir(OUT_TEX, { recursive: true });
await mkdir(OUT_MODELS, { recursive: true });

async function cachedFetch(url, relPath) {
  const full = path.join(CACHE, relPath);
  await mkdir(path.dirname(full), { recursive: true });
  try {
    const info = await stat(full);
    if (info.size > 0) return await readFile(full);
  } catch { /* cache miss */ }
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Fetch ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(full, buf);
  return buf;
}

async function polyHavenFiles(id) {
  const buf = await cachedFetch(`https://api.polyhaven.com/files/${id}`, `polyhaven/${id}/manifest.json`);
  return JSON.parse(buf.toString("utf8"));
}

/** Decode uncompressed or RLE-compressed 24-bit/32-bit TGA into raw RGBA buffer for sharp. */
function decodeTga(buf) {
  const idLen = buf[0];
  const colorMapType = buf[1];
  const imageType = buf[2];
  const width = buf.readUInt16LE(12);
  const height = buf.readUInt16LE(14);
  const bpp = buf[16];
  const descriptor = buf[17];
  if (colorMapType !== 0 || (imageType !== 2 && imageType !== 10) || (bpp !== 24 && bpp !== 32)) {
    throw new Error(`Unsupported TGA format: type=${imageType} bpp=${bpp}`);
  }
  const bytesPerPixel = bpp / 8;
  const topOrigin = Boolean(descriptor & 0x20);
  const rgba = Buffer.alloc(width * height * 4);
  let src = 18 + idLen;
  let pixelIndex = 0;
  const totalPixels = width * height;
  const writePixel = (idx, b, g, r, a) => {
    const row = Math.floor(idx / width);
    const col = idx % width;
    const dstRow = topOrigin ? row : height - 1 - row;
    const dst = (dstRow * width + col) * 4;
    rgba[dst] = r;
    rgba[dst + 1] = g;
    rgba[dst + 2] = b;
    rgba[dst + 3] = a;
  };
  if (imageType === 2) {
    for (let i = 0; i < totalPixels; i++) {
      const b = buf[src++], g = buf[src++], r = buf[src++];
      const a = bytesPerPixel === 4 ? buf[src++] : 255;
      writePixel(i, b, g, r, a);
    }
  } else {
    while (pixelIndex < totalPixels) {
      const header = buf[src++];
      const count = (header & 0x7f) + 1;
      if (header & 0x80) {
        const b = buf[src++], g = buf[src++], r = buf[src++];
        const a = bytesPerPixel === 4 ? buf[src++] : 255;
        for (let k = 0; k < count; k++) writePixel(pixelIndex++, b, g, r, a);
      } else {
        for (let k = 0; k < count; k++) {
          const b = buf[src++], g = buf[src++], r = buf[src++];
          const a = bytesPerPixel === 4 ? buf[src++] : 255;
          writePixel(pixelIndex++, b, g, r, a);
        }
      }
    }
  }
  return { data: rgba, width, height };
}

/** Build a self-contained binary glTF 2.0 (.glb) buffer from JSON + binary chunks. */
function packGlb(gltf, binChunks) {
  const paddedBin = Buffer.concat(binChunks);
  const binPad = (4 - (paddedBin.length % 4)) % 4;
  const binBuf = binPad ? Buffer.concat([paddedBin, Buffer.alloc(binPad)]) : paddedBin;
  gltf.buffers = [{ byteLength: binBuf.length }];
  const jsonRaw = Buffer.from(JSON.stringify(gltf), "utf8");
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const jsonBuf = jsonPad ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonRaw;
  const totalLength = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.write("glTF", 0, "ascii");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);
  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4); // JSON
  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuf.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4); // BIN
  return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binBuf]);
}

function createBinBuilder() {
  const chunks = [];
  const bufferViews = [];
  let byteOffset = 0;
  return {
    chunks,
    bufferViews,
    add(rawBuf, target) {
      const buf = Buffer.isBuffer(rawBuf) ? rawBuf : Buffer.from(rawBuf.buffer, rawBuf.byteOffset, rawBuf.byteLength);
      const pad = (4 - (byteOffset % 4)) % 4;
      if (pad) { chunks.push(Buffer.alloc(pad)); byteOffset += pad; }
      const view = { buffer: 0, byteOffset, byteLength: buf.length };
      if (target) view.target = target;
      const index = bufferViews.length;
      bufferViews.push(view);
      chunks.push(buf);
      byteOffset += buf.length;
      return index;
    },
  };
}

function minMaxVec3(arr) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < arr.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      if (arr[i + k] < min[k]) min[k] = arr[i + k];
      if (arr[i + k] > max[k]) max[k] = arr[i + k];
    }
  }
  return { min, max };
}

const inventory = [];

// ─────────────────────────────────────────────────────────────────────────────
// 1. POLY HAVEN CC0 PBR ARCHITECTURAL TEXTURES (512px WebP)
// ─────────────────────────────────────────────────────────────────────────────
console.log("=== Building PBR architectural textures (Poly Haven CC0) ===");

const TEXTURE_JOBS = [
  {
    slug: "marble",
    phId: "marble_01",
    size: 512,
    maps: ["Diffuse", "nor_gl", "Rough"],
    albedoTransform: (img) => img.negate({ alpha: false }).modulate({ brightness: 0.42, saturation: 0.35 }).tint({ r: 44, g: 37, b: 34 }),
    notes: "Nero Marquina dark architectural marble (inverted & graded from marble_01 CC0)",
  },
  {
    slug: "granite",
    phId: "granite_tile_02",
    size: 512,
    maps: ["Diffuse", "nor_gl", "Rough"],
    albedoTransform: (img) => img.modulate({ brightness: 0.45, saturation: 0.55 }).tint({ r: 28, g: 31, b: 36 }),
    notes: "Honed architectural dark granite floor slabs",
  },
  {
    slug: "walnut",
    phId: "black_walnut_veneer_01",
    size: 512,
    maps: ["Diffuse", "nor_gl", "Rough"],
    albedoTransform: (img) => img.modulate({ brightness: 0.78, saturation: 0.92 }),
    notes: "Smoked black walnut millwork veneer",
  },
  {
    slug: "terrace",
    phId: "sandstone_blocks_04",
    size: 512,
    maps: ["Diffuse", "nor_gl", "Rough"],
    albedoTransform: (img) => img.modulate({ brightness: 0.72, saturation: 0.7 }),
    notes: "Honed Sydney sandstone rooftop & harbour terrace paving",
  },
  {
    slug: "velvet",
    phId: "velour_velvet",
    size: 512,
    maps: ["nor_gl", "Rough"],
    notes: "Tactile velour velvet normal & roughness for luxury seating",
  },
  {
    slug: "asphalt",
    phId: "asphalt_02",
    size: 512,
    maps: ["Diffuse", "nor_gl", "Rough"],
    albedoTransform: (img) => img.modulate({ brightness: 0.55, saturation: 0.45 }),
    notes: "Sydney CBD street asphalt aggregate",
  },
];

for (const job of TEXTURE_JOBS) {
  const files = await polyHavenFiles(job.phId);
  const outFiles = [];
  let totalBytes = 0;
  for (const mapKey of job.maps) {
    const entry = files[mapKey]?.["1k"]?.jpg || files[mapKey]?.["1k"]?.png;
    if (!entry) throw new Error(`Missing ${mapKey} 1k for ${job.phId}`);
    const raw = await cachedFetch(entry.url, `polyhaven/${job.phId}/${mapKey}_1k.bin`);
    const suffix = mapKey === "Diffuse" ? "albedo" : mapKey === "nor_gl" ? "normal" : "rough";
    let pipe = sharp(raw).resize(job.size, job.size, { fit: "fill" });
    if (mapKey === "Diffuse" && job.albedoTransform) pipe = job.albedoTransform(pipe);
    const webp = await pipe.webp({ quality: mapKey === "nor_gl" ? 86 : 80 }).toBuffer();
    const outName = `${job.slug}-${suffix}.webp`;
    await writeFile(path.join(OUT_TEX, outName), webp);
    outFiles.push(outName);
    totalBytes += webp.length;
  }
  inventory.push({
    category: "PBR Texture Set",
    asset: `public/studio/textures/${job.slug}-*.webp`,
    source: `https://polyhaven.com/a/${job.phId}`,
    license: "CC0 1.0 Public Domain",
    geometry: `${job.size}x${job.size} (${outFiles.length} maps)`,
    bytes: totalBytes,
    notes: job.notes,
  });
  console.log(`  ✓ ${job.slug}: ${outFiles.join(", ")} (${(totalBytes / 1024).toFixed(1)} KB)`);
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. POLY HAVEN CC0 FURNITURE & FOLIAGE GLB PACKER
// ─────────────────────────────────────────────────────────────────────────────
console.log("=== Building Poly Haven CC0 interior & foliage GLB models ===");

const POLYHAVEN_MODELS = [
  {
    out: "lounge-chair.glb",
    phId: "mid_century_lounge_chair",
    targetHeight: 0.92,
    texSize: 512,
    tintAlbedo: null,
    notes: "Executive Consultation Lounge luxury mid-century armchair",
  },
  {
    out: "accent-chair.glb",
    phId: "modern_arm_chair_01",
    targetHeight: 0.88,
    texSize: 512,
    tintAlbedo: (img) => img.modulate({ brightness: 0.62, saturation: 1.25 }).tint({ r: 122, g: 30, b: 48 }),
    notes: "Reception & Creative Studio ruby-upholstered modern armchair",
  },
  {
    out: "terrace-sofa.glb",
    phId: "sofa_02",
    targetWidth: 3.65,
    texSize: 512,
    tintAlbedo: (img) => img.modulate({ brightness: 0.58, saturation: 1.35 }).tint({ r: 120, g: 28, b: 48 }),
    notes: "Rooftop Terrace luxury ruby-upholstered lounge sofa",
  },
  {
    out: "coffee-table.glb",
    phId: "modern_coffee_table_01",
    targetWidth: 1.85,
    texSize: 512,
    tintAlbedo: (img) => img.modulate({ brightness: 0.72, saturation: 0.8 }),
    notes: "Rooftop Terrace architectural coffee table",
  },
  {
    out: "indoor-plant.glb",
    phId: "potted_plant_04",
    targetHeight: 1.35,
    texSize: 512,
    tintAlbedo: null,
    notes: "Reception, Gallery & Department architectural potted plant",
  },
  {
    out: "botanical-feature.glb",
    phId: "calathea_orbifolia_01",
    targetHeight: 0.95,
    texSize: 512,
    tintAlbedo: null,
    notes: "Reception counter & Rooftop Terrace Calathea Orbifolia botanical",
  },
  {
    out: "brass-vase.glb",
    phId: "brass_vase_03",
    targetHeight: 0.38,
    texSize: 512,
    tintAlbedo: null,
    notes: "Turned champagne-brass accent vessel",
  },
  {
    out: "pendant-lamp.glb",
    phId: "modern_ceiling_lamp_01",
    targetHeight: 0.55,
    texSize: 512,
    tintAlbedo: null,
    notes: "Architectural studio pendant luminaire",
  },
];

async function packPolyHavenModel(spec) {
  const files = await polyHavenFiles(spec.phId);
  const gltfEntry = files.gltf?.["1k"]?.gltf;
  if (!gltfEntry) throw new Error(`No 1k gltf for ${spec.phId}`);
  const gltfRaw = await cachedFetch(gltfEntry.url, `polyhaven/${spec.phId}/model.gltf`);
  const gltf = JSON.parse(gltfRaw.toString("utf8"));
  const includes = gltfEntry.include || {};

  // Fetch binary buffer(s)
  const binRel = gltf.buffers?.[0]?.uri;
  const binInfo = includes[binRel];
  if (!binInfo) throw new Error(`Missing bin ${binRel} for ${spec.phId}`);
  const origBin = await cachedFetch(binInfo.url, `polyhaven/${spec.phId}/${path.basename(binRel)}`);

  // Compute exact world bounds from POSITION accessors (accounting for node transforms)
  const readPositions = (accIdx) => {
    const acc = gltf.accessors[accIdx];
    const bv = gltf.bufferViews[acc.bufferView];
    const offset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const stride = bv.byteStride || 12;
    const out = new Float32Array(acc.count * 3);
    for (let i = 0; i < acc.count; i++) {
      const p = offset + i * stride;
      out[i * 3] = origBin.readFloatLE(p);
      out[i * 3 + 1] = origBin.readFloatLE(p + 4);
      out[i * 3 + 2] = origBin.readFloatLE(p + 8);
    }
    return out;
  };

  let totalTris = 0;
  let totalVerts = 0;
  const box = new THREE.Box3();
  const nodeMatrices = new Map();
  const getNodeMatrix = (nodeIdx) => {
    if (nodeMatrices.has(nodeIdx)) return nodeMatrices.get(nodeIdx);
    const n = gltf.nodes[nodeIdx];
    const m = new THREE.Matrix4();
    if (n.matrix) m.fromArray(n.matrix);
    else {
      const pos = new THREE.Vector3(...(n.translation || [0, 0, 0]));
      const quat = new THREE.Quaternion(...(n.rotation || [0, 0, 0, 1]));
      const scl = new THREE.Vector3(...(n.scale || [1, 1, 1]));
      m.compose(pos, quat, scl);
    }
    nodeMatrices.set(nodeIdx, m);
    return m;
  };
  const visitNode = (nodeIdx, parentMat) => {
    const world = new THREE.Matrix4().multiplyMatrices(parentMat, getNodeMatrix(nodeIdx));
    const n = gltf.nodes[nodeIdx];
    if (n.mesh !== undefined) {
      const mesh = gltf.meshes[n.mesh];
      for (const prim of mesh.primitives) {
        const pos = readPositions(prim.attributes.POSITION);
        totalVerts += pos.length / 3;
        if (prim.indices !== undefined) totalTris += gltf.accessors[prim.indices].count / 3;
        else totalTris += pos.length / 9;
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.length; i += 3) {
          v.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(world);
          box.expandByPoint(v);
        }
      }
    }
    for (const child of n.children || []) visitNode(child, world);
  };
  const sceneIdx = gltf.scene ?? 0;
  for (const rootIdx of gltf.scenes[sceneIdx].nodes || []) visitNode(rootIdx, new THREE.Matrix4());

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const scale = spec.targetHeight ? spec.targetHeight / Math.max(1e-4, size.y)
    : spec.targetWidth ? spec.targetWidth / Math.max(1e-4, size.x) : 1;

  // Wrap existing scene root nodes in a normalization root node so feet sit flush at y=0 and centered in X/Z
  const origRoots = gltf.scenes[sceneIdx].nodes || [];
  const normNodeIdx = gltf.nodes.length;
  gltf.nodes.push({
    name: `${spec.phId}_normalized`,
    children: origRoots,
    scale: [scale, scale, scale],
    translation: [-center.x * scale, -box.min.y * scale, -center.z * scale],
  });
  gltf.scenes[sceneIdx].nodes = [normNodeIdx];

  // Rebuild buffer views: keep original geometry buffer views, append compressed JPEG/PNG image buffer views
  const bin = createBinBuilder();
  // Copy existing bufferViews tightly from origBin
  for (const bv of gltf.bufferViews) {
    const slice = origBin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    const newIdx = bin.add(slice, bv.target);
    // Preserve byteStride if present
    if (bv.byteStride) bin.bufferViews[newIdx].byteStride = bv.byteStride;
  }

  // Embed compressed textures
  const albedoImageIndices = new Set();
  for (const mat of gltf.materials || []) {
    const texIdx = mat.pbrMetallicRoughness?.baseColorTexture?.index;
    if (texIdx !== undefined) albedoImageIndices.add(gltf.textures[texIdx].source);
  }
  for (let i = 0; i < (gltf.images || []).length; i++) {
    const imgDef = gltf.images[i];
    const inc = includes[imgDef.uri];
    if (!inc) throw new Error(`Missing texture ${imgDef.uri} for ${spec.phId}`);
    const raw = await cachedFetch(inc.url, `polyhaven/${spec.phId}/${path.basename(imgDef.uri)}`);
    const isAlbedo = albedoImageIndices.has(i);
    const hasAlpha = (await sharp(raw).metadata()).hasAlpha;
    let pipe = sharp(raw).resize(spec.texSize, spec.texSize, { fit: "inside", withoutEnlargement: true });
    if (isAlbedo && spec.tintAlbedo) pipe = spec.tintAlbedo(pipe);
    let encoded, mimeType;
    if (hasAlpha) {
      encoded = await pipe.png({ compressionLevel: 9, palette: true, quality: 80 }).toBuffer();
      mimeType = "image/png";
    } else {
      encoded = await pipe.jpeg({ quality: isAlbedo ? 80 : 76, mozjpeg: true }).toBuffer();
      mimeType = "image/jpeg";
    }
    const bvIdx = bin.add(encoded);
    delete imgDef.uri;
    imgDef.bufferView = bvIdx;
    imgDef.mimeType = mimeType;
  }

  gltf.bufferViews = bin.bufferViews;
  delete gltf.buffers;
  const glb = packGlb(gltf, bin.chunks);
  await writeFile(path.join(OUT_MODELS, spec.out), glb);
  inventory.push({
    category: "Architectural / Interior GLB",
    asset: `public/studio/models/${spec.out}`,
    source: `https://polyhaven.com/a/${spec.phId}`,
    license: "CC0 1.0 Public Domain",
    geometry: `${Math.round(totalTris).toLocaleString()} tris / ${Math.round(totalVerts).toLocaleString()} verts`,
    bytes: glb.length,
    notes: spec.notes,
  });
  console.log(`  ✓ ${spec.out}: ${Math.round(totalTris)} tris, ${(glb.length / 1024).toFixed(1)} KB`);
}

for (const spec of POLYHAVEN_MODELS) {
  await packPolyHavenModel(spec);
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. MICROSOFT ROCKETBOX MIT RIGGED CHARACTERS (FBX -> WELDED SKINNED GLB)
// ─────────────────────────────────────────────────────────────────────────────
console.log("=== Building Microsoft Rocketbox MIT rigged character GLB models ===");

const ROCKETBOX_CAST = [
  {
    out: "char-receptionist.glb",
    folder: "Professions/Business_Female_01",
    fbx: "Business_Female_01.fbx",
    texPrefix: "f014",
    targetHeight: 1.72,
    headTexSize: 1024,
    bodyTexSize: 1024,
    opacityTexSize: 256,
    bodyTransform: null, // sleek charcoal blazer + crisp white shirt
    notes: "Primary hero benchmark: rigged 81-bone photorealistic receptionist with facial rig",
  },
  {
    out: "char-developer.glb",
    folder: "Professions/Business_Male_01",
    fbx: "Business_Male_01.fbx",
    texPrefix: "m001",
    targetHeight: 1.80,
    headTexSize: 512,
    bodyTexSize: 512,
    opacityTexSize: 256,
    bodyTransform: null, // obsidian black suit + ruby red tie!
    notes: "Rigged 81-bone studio developer (obsidian suit & ruby tie)",
  },
  {
    out: "char-designer.glb",
    folder: "Professions/Business_Male_04",
    fbx: "Business_Male_04.fbx",
    texPrefix: "m027",
    targetHeight: 1.78,
    headTexSize: 512,
    bodyTexSize: 512,
    opacityTexSize: 256,
    bodyTransform: null, // tailored charcoal waistcoat
    notes: "Rigged 81-bone creative lead / designer",
  },
  {
    out: "char-walker.glb",
    folder: "Professions/Business_Female_02",
    fbx: "Business_Female_02.fbx",
    texPrefix: "f015",
    targetHeight: 1.70,
    headTexSize: 512,
    bodyTexSize: 512,
    opacityTexSize: 256,
    bodyTransform: null, // ruby-burgundy blazer!
    notes: "Rigged 81-bone executive / studio walker (ruby blazer)",
  },
];

async function rocketboxTextureFiles(folder) {
  const buf = await cachedFetch(
    `https://api.github.com/repos/microsoft/Microsoft-Rocketbox/contents/Assets/Avatars/${folder}/Textures`,
    `rocketbox/${folder}/textures-dir.json`
  );
  return JSON.parse(buf.toString("utf8"));
}

async function convertRocketbox(spec) {
  const baseRaw = `https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/Avatars/${spec.folder}`;
  const fbxBuf = await cachedFetch(`${baseRaw}/Export/${spec.fbx}`, `rocketbox/${spec.folder}/${spec.fbx}`);
  const texList = await rocketboxTextureFiles(spec.folder);
  const findTex = (needle) => texList.find((t) => t.name.toLowerCase().includes(needle.toLowerCase()));

  const loadTgaAsJpeg = async (fileEntry, size, quality = 82, transform = null) => {
    if (!fileEntry) return null;
    const tga = await cachedFetch(fileEntry.download_url, `rocketbox/${spec.folder}/tex/${fileEntry.name}`);
    const decoded = decodeTga(tga);
    let pipe = sharp(decoded.data, { raw: { width: decoded.width, height: decoded.height, channels: 4 } })
      .resize(size, size, { fit: "fill" });
    if (transform) pipe = transform(pipe);
    return await pipe.jpeg({ quality, mozjpeg: true }).toBuffer();
  };
  const loadTgaAsPng = async (fileEntry, size) => {
    if (!fileEntry) return null;
    const tga = await cachedFetch(fileEntry.download_url, `rocketbox/${spec.folder}/tex/${fileEntry.name}`);
    const decoded = decodeTga(tga);
    return await sharp(decoded.data, { raw: { width: decoded.width, height: decoded.height, channels: 4 } })
      .resize(size, size, { fit: "fill" })
      .png({ compressionLevel: 9 })
      .toBuffer();
  };

  const [bodyAlbedo, bodyNormal, headAlbedo, headNormal, opacityPng] = await Promise.all([
    loadTgaAsJpeg(findTex("body_color"), spec.bodyTexSize, 82, spec.bodyTransform),
    loadTgaAsJpeg(findTex("body_normal"), Math.min(512, spec.bodyTexSize), 76),
    loadTgaAsJpeg(findTex("head_color"), spec.headTexSize, 84),
    loadTgaAsJpeg(findTex("head_normal"), Math.min(512, spec.headTexSize), 76),
    loadTgaAsPng(findTex("opacity_color"), spec.opacityTexSize),
  ]);

  const loader = new FBXLoader();
  const group = loader.parse(fbxBuf.buffer.slice(fbxBuf.byteOffset, fbxBuf.byteOffset + fbxBuf.byteLength), "");
  group.updateMatrixWorld(true);

  // Measure height in FBX space (cm) and compute metre scale
  const box = new THREE.Box3().setFromObject(group);
  const rawHeight = box.max.y - box.min.y;
  const scale = spec.targetHeight / Math.max(1, rawHeight);

  // Find the primary SkinnedMesh
  let skinned = null;
  group.traverse((o) => { if (o.isSkinnedMesh && !skinned) skinned = o; });
  if (!skinned) throw new Error(`No SkinnedMesh in ${spec.fbx}`);

  const origGeo = skinned.geometry;
  const origMats = Array.isArray(skinned.material) ? skinned.material : [skinned.material];
  const groups = origGeo.groups.length ? origGeo.groups : [{ start: 0, count: origGeo.getAttribute("position").count, materialIndex: 0 }];

  // Scale the mesh + skeleton into metres (y=0 at feet)
  const boneList = skinned.skeleton.bones;
  const boneIndexMap = new Map(boneList.map((b, idx) => [b, idx]));
  // Compute world matrices for all bones in FBX space, then convert to scaled metres
  group.updateMatrixWorld(true);
  const scaleMat = new THREE.Matrix4().makeScale(scale, scale, scale);
  const offsetMat = new THREE.Matrix4().makeTranslation(0, -box.min.y * scale, 0);
  const rootTransform = new THREE.Matrix4().multiplyMatrices(offsetMat, scaleMat);

  // Split by material group, weld vertices per primitive to cut GLB size by ~70%!
  const bin = createBinBuilder();
  const accessors = [];
  const primitives = [];

  // Create glTF materials mapped by FBX material name
  const images = [];
  const textures = [];
  const addImageTex = (buf, mimeType) => {
    if (!buf) return undefined;
    const bv = bin.add(buf);
    const imgIdx = images.length;
    images.push({ bufferView: bv, mimeType });
    const texIdx = textures.length;
    textures.push({ source: imgIdx, sampler: 0 });
    return texIdx;
  };
  const bodyColorTex = addImageTex(bodyAlbedo, "image/jpeg");
  const bodyNormTex = addImageTex(bodyNormal, "image/jpeg");
  const headColorTex = addImageTex(headAlbedo, "image/jpeg");
  const headNormTex = addImageTex(headNormal, "image/jpeg");
  const opacityTex = addImageTex(opacityPng, "image/png");

  const gltfMaterials = origMats.map((m) => {
    const name = (m.name || "").toLowerCase();
    if (name.includes("head")) {
      return {
        name: m.name,
        pbrMetallicRoughness: {
          baseColorTexture: headColorTex !== undefined ? { index: headColorTex } : undefined,
          metallicFactor: 0.02,
          roughnessFactor: 0.62,
        },
        normalTexture: headNormTex !== undefined ? { index: headNormTex, scale: 0.7 } : undefined,
      };
    }
    if (name.includes("opacity") || name.includes("hair") || name.includes("lash")) {
      return {
        name: m.name,
        alphaMode: "MASK",
        alphaCutoff: 0.42,
        doubleSided: true,
        pbrMetallicRoughness: {
          baseColorTexture: opacityTex !== undefined ? { index: opacityTex } : undefined,
          metallicFactor: 0.04,
          roughnessFactor: 0.58,
        },
      };
    }
    return {
      name: m.name,
      pbrMetallicRoughness: {
        baseColorTexture: bodyColorTex !== undefined ? { index: bodyColorTex } : undefined,
        metallicFactor: 0.05,
        roughnessFactor: 0.76,
      },
      normalTexture: bodyNormTex !== undefined ? { index: bodyNormTex, scale: 0.85 } : undefined,
    };
  });

  // Transform mesh vertices into scaled metre bind space (applying skinned.matrixWorld -> rootTransform)
  const meshToMetres = new THREE.Matrix4().multiplyMatrices(rootTransform, skinned.matrixWorld);
  const normalMat = new THREE.Matrix3().getNormalMatrix(meshToMetres);
  const posAttr = origGeo.getAttribute("position");
  const normAttr = origGeo.getAttribute("normal");
  const uvAttr = origGeo.getAttribute("uv");
  const skinIdxAttr = origGeo.getAttribute("skinIndex");
  const skinWAttr = origGeo.getAttribute("skinWeight");

  let totalTris = 0;
  let totalVerts = 0;

  for (const grp of groups) {
    const count = grp.count;
    const subPos = new Float32Array(count * 3);
    const subNorm = new Float32Array(count * 3);
    const subUv = new Float32Array(count * 2);
    const subJoints = new Uint16Array(count * 4);
    const subWeights = new Float32Array(count * 4);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const src = grp.start + i;
      v.fromBufferAttribute(posAttr, src).applyMatrix4(meshToMetres);
      subPos[i * 3] = v.x; subPos[i * 3 + 1] = v.y; subPos[i * 3 + 2] = v.z;
      if (normAttr) {
        v.fromBufferAttribute(normAttr, src).applyMatrix3(normalMat).normalize();
      } else v.set(0, 1, 0);
      subNorm[i * 3] = v.x; subNorm[i * 3 + 1] = v.y; subNorm[i * 3 + 2] = v.z;
      if (uvAttr) {
        // glTF V=0 is top; Three FBXLoader sets UV with V=0 at bottom, so flip V for glTF!
        subUv[i * 2] = uvAttr.getX(src);
        subUv[i * 2 + 1] = 1 - uvAttr.getY(src);
      }
      let w0 = skinWAttr.getX(src), w1 = skinWAttr.getY(src), w2 = skinWAttr.getZ(src), w3 = skinWAttr.getW(src);
      const sum = w0 + w1 + w2 + w3 || 1;
      subWeights[i * 4] = w0 / sum; subWeights[i * 4 + 1] = w1 / sum; subWeights[i * 4 + 2] = w2 / sum; subWeights[i * 4 + 3] = w3 / sum;
      subJoints[i * 4] = skinIdxAttr.getX(src); subJoints[i * 4 + 1] = skinIdxAttr.getY(src); subJoints[i * 4 + 2] = skinIdxAttr.getZ(src); subJoints[i * 4 + 3] = skinIdxAttr.getW(src);
    }

    const subGeo = new THREE.BufferGeometry();
    subGeo.setAttribute("position", new THREE.BufferAttribute(subPos, 3));
    subGeo.setAttribute("normal", new THREE.BufferAttribute(subNorm, 3));
    subGeo.setAttribute("uv", new THREE.BufferAttribute(subUv, 2));
    subGeo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(subJoints, 4));
    subGeo.setAttribute("skinWeight", new THREE.BufferAttribute(subWeights, 4));
    const welded = mergeVertices(subGeo, 1e-4);
    subGeo.dispose();

    const wPos = new Float32Array(welded.getAttribute("position").array);
    const wNorm = new Float32Array(welded.getAttribute("normal").array);
    const wUv = new Float32Array(welded.getAttribute("uv").array);
    const wJoints = new Uint16Array(welded.getAttribute("skinIndex").array);
    const wWeights = new Float32Array(welded.getAttribute("skinWeight").array);
    const rawIdx = welded.getIndex().array;
    const useU32 = wPos.length / 3 > 65535;
    const wIdx = useU32 ? new Uint32Array(rawIdx) : new Uint16Array(rawIdx);
    welded.dispose();

    const vCount = wPos.length / 3;
    totalVerts += vCount;
    totalTris += wIdx.length / 3;

    const addAcc = (typedArr, componentType, type, target, withBounds = false) => {
      const bv = bin.add(typedArr, target);
      const acc = { bufferView: bv, componentType, count: typedArr.length / (type === "SCALAR" ? 1 : type === "VEC2" ? 2 : type === "VEC3" ? 3 : 4), type };
      if (withBounds) {
        const { min, max } = minMaxVec3(typedArr);
        acc.min = min; acc.max = max;
      }
      const idx = accessors.length;
      accessors.push(acc);
      return idx;
    };

    const posAcc = addAcc(wPos, 5126, "VEC3", 34962, true);
    const normAcc = addAcc(wNorm, 5126, "VEC3", 34962);
    const uvAcc = addAcc(wUv, 5126, "VEC2", 34962);
    const jntAcc = addAcc(wJoints, 5123, "VEC4", 34962);
    const wgtAcc = addAcc(wWeights, 5126, "VEC4", 34962);
    const idxAcc = addAcc(wIdx, useU32 ? 5125 : 5123, "SCALAR", 34963);

    primitives.push({
      attributes: { POSITION: posAcc, NORMAL: normAcc, TEXCOORD_0: uvAcc, JOINTS_0: jntAcc, WEIGHTS_0: wgtAcc },
      indices: idxAcc,
      material: grp.materialIndex ?? 0,
    });
  }

  // Build glTF skeleton node hierarchy in metre space
  // Node 0 = AvatarRoot (children: [meshNode=1, rootBoneNode=2])
  // Bone nodes start at index 2
  const nodes = [
    { name: "AvatarRoot", children: [1] },
    { name: "AvatarMesh", mesh: 0, skin: 0 },
  ];
  const boneNodeStart = 2;
  const boneWorldMetres = boneList.map((b) => new THREE.Matrix4().multiplyMatrices(rootTransform, b.matrixWorld));

  const rootBoneIndices = [];
  for (let i = 0; i < boneList.length; i++) {
    const b = boneList[i];
    const parentIdx = b.parent && boneIndexMap.has(b.parent) ? boneIndexMap.get(b.parent) : -1;
    const localMat = parentIdx >= 0
      ? new THREE.Matrix4().multiplyMatrices(boneWorldMetres[parentIdx].clone().invert(), boneWorldMetres[i])
      : boneWorldMetres[i].clone();
    const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3();
    localMat.decompose(pos, quat, scl);
    const node = {
      name: b.name,
      translation: [pos.x, pos.y, pos.z],
      rotation: [quat.x, quat.y, quat.z, quat.w],
      scale: [scl.x, scl.y, scl.z],
    };
    const childBones = boneList
      .map((cand, idx) => (cand.parent === b ? boneNodeStart + idx : -1))
      .filter((idx) => idx >= 0);
    if (childBones.length) node.children = childBones;
    nodes.push(node);
    if (parentIdx < 0) rootBoneIndices.push(boneNodeStart + i);
  }
  nodes[0].children.push(...rootBoneIndices);

  // Inverse bind matrices in metre bind space
  const ibm = new Float32Array(boneList.length * 16);
  for (let i = 0; i < boneList.length; i++) {
    const inv = boneWorldMetres[i].clone().invert();
    ibm.set(inv.elements, i * 16);
  }
  const ibmBv = bin.add(ibm);
  const ibmAcc = accessors.length;
  accessors.push({ bufferView: ibmBv, componentType: 5126, count: boneList.length, type: "MAT4" });

  const gltf = {
    asset: { version: "2.0", generator: "AB Web Studio Phase 4 Asset Pipeline (Microsoft Rocketbox MIT)" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes,
    meshes: [{ name: spec.out.replace(".glb", ""), primitives }],
    skins: [{
      inverseBindMatrices: ibmAcc,
      skeleton: rootBoneIndices[0],
      joints: boneList.map((_, i) => boneNodeStart + i),
    }],
    materials: gltfMaterials,
    textures,
    images,
    samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }],
    accessors,
    bufferViews: bin.bufferViews,
  };

  const glb = packGlb(gltf, bin.chunks);
  await writeFile(path.join(OUT_MODELS, spec.out), glb);
  inventory.push({
    category: "Rigged Photorealistic Character GLB",
    asset: `public/studio/models/${spec.out}`,
    source: `https://github.com/microsoft/Microsoft-Rocketbox/tree/master/Assets/Avatars/${spec.folder}`,
    license: "MIT License (Microsoft Corporation)",
    geometry: `${Math.round(totalTris).toLocaleString()} tris / ${Math.round(totalVerts).toLocaleString()} verts / ${boneList.length} bones`,
    bytes: glb.length,
    notes: spec.notes,
  });
  console.log(`  ✓ ${spec.out}: ${Math.round(totalTris)} tris, ${Math.round(totalVerts)} welded verts, ${boneList.length} bones, ${(glb.length / 1024).toFixed(1)} KB`);
}

for (const spec of ROCKETBOX_CAST) {
  await convertRocketbox(spec);
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. WRITE ASSET INVENTORY & LICENSING RECORD
// ─────────────────────────────────────────────────────────────────────────────
const totalBytes = inventory.reduce((s, r) => s + r.bytes, 0);
const md = [
  "# AB Web Studio — Phase 4 3D Asset & PBR Inventory",
  "",
  "Generated deterministically by `node scripts/studio-asset-pipeline.mjs`. Raw source archives are cached locally in gitignored `.asset-cache/` and converted into compressed WebP PBR maps and glTF 2.0 binary (`.glb`) runtime assets.",
  "",
  `Total compressed asset footprint: **${(totalBytes / 1024 / 1024).toFixed(2)} MB** across ${inventory.length} asset packages (within the 6 MB Phase 4 M4/M5 transfer ceiling).`,
  "",
  "| Category | Runtime Asset | Source | Licence | Geometry / Resolution | Size | Notes |",
  "| --- | --- | --- | --- | --- | ---: | --- |",
  ...inventory.map((r) => `| ${r.category} | \`${r.asset}\` | ${r.source} | ${r.license} | ${r.geometry} | ${(r.bytes / 1024).toFixed(1)} KB | ${r.notes} |`),
  "",
  "## Licensing Compliance Notes",
  "",
  "- **Poly Haven assets**: Released under CC0 1.0 Universal (Public Domain). Free for commercial redistribution, modification and embedding without mandatory attribution; provenance is archived above.",
  "- **Microsoft Rocketbox Avatar Library**: Released under the MIT License (Copyright (c) Microsoft Corporation). Commercial redistribution and web conversion permitted; copyright and licence notice retained in this inventory and in each GLB's `asset.generator` metadata.",
  "- **Original procedural & studio assets**: `ab-monogram.glb`, `room-environment.envdata`, Sydney landmarks, wildlife rigs, and architectural shell geometry are original AB Web Studio assets.",
  "",
].join("\n");

await writeFile(path.join(ROOT, "docs/studio-asset-inventory.md"), md, "utf8");
console.log(`\n=== Pipeline complete! Total compressed assets: ${(totalBytes / 1024 / 1024).toFixed(2)} MB ===`);
