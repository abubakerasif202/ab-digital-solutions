import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { STUDIO_ASSET_REV, studioModelUrls, studioTextureUrls } from "../app/studio/studio-assets.ts";

function parseGlbJson(buffer) {
  assert.equal(buffer.toString("ascii", 0, 4), "glTF");
  assert.equal(buffer.readUInt32LE(4), 2);
  assert.equal(buffer.readUInt32LE(8), buffer.length);
  const jsonLen = buffer.readUInt32LE(12);
  assert.equal(buffer.readUInt32LE(16), 0x4e4f534a);
  return JSON.parse(buffer.subarray(20, 20 + jsonLen).toString("utf8"));
}

test("all Phase 4 PBR textures and authored GLBs exist, are valid, and stay within the 6 MB transfer budget", async () => {
  const config = await readFile(new URL("../next.config.ts", import.meta.url), "utf8");
  assert.match(config, new RegExp(`const STUDIO_ASSET_REV = "${STUDIO_ASSET_REV}"`));
  assert.match(config, /\/studio\/\$\{STUDIO_ASSET_REV\}\/models\/:file/);
  assert.match(config, /\/studio\/\$\{STUDIO_ASSET_REV\}\/textures\/:file/);

  let totalBytes = 0;

  for (const [key, url] of Object.entries(studioTextureUrls)) {
    assert.ok(url.startsWith(`/studio/${STUDIO_ASSET_REV}/textures/`), key);
    const filename = url.split("/").pop();
    const buf = await readFile(new URL(`../public/studio/textures/${filename}`, import.meta.url));
    assert.equal(buf.toString("ascii", 0, 4), "RIFF", filename);
    assert.equal(buf.toString("ascii", 8, 12), "WEBP", filename);
    assert.ok(buf.length > 512 && buf.length < 250_000, `${filename}: ${buf.length} bytes`);
    totalBytes += buf.length;
  }

  for (const [key, url] of Object.entries(studioModelUrls)) {
    assert.ok(url.startsWith(`/studio/${STUDIO_ASSET_REV}/models/`), key);
    const filename = url.split("/").pop();
    const buf = await readFile(new URL(`../public/studio/models/${filename}`, import.meta.url));
    const json = parseGlbJson(buf);
    assert.ok(Array.isArray(json.meshes) && json.meshes.length > 0, `${filename} has meshes`);
    assert.ok(Array.isArray(json.materials) && json.materials.length > 0, `${filename} has materials`);
    if (filename.startsWith("char-")) {
      assert.ok(Array.isArray(json.skins) && json.skins.length === 1, `${filename} is skinned`);
      assert.ok(json.skins[0].joints.length >= 60, `${filename} retains full articulated skeleton`);
      assert.ok(buf.length < 850_000, `${filename} stays compact (${buf.length} bytes)`);
    } else {
      assert.ok(buf.length < 600_000, `${filename} stays compact (${buf.length} bytes)`);
    }
    totalBytes += buf.length;
  }

  assert.ok(totalBytes <= 6 * 1024 * 1024, `Total Phase 4 asset package ${(totalBytes / 1024 / 1024).toFixed(2)} MB exceeds 6 MB budget`);

  const inventory = await readFile(new URL("../docs/studio-asset-inventory.md", import.meta.url), "utf8");
  assert.match(inventory, /CC0 1\.0 Public Domain/);
  assert.match(inventory, /MIT License/);
});
