import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the two display faces in the first-view headline preload and keep font swap", async () => {
  const layout = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
  const display = layout.match(/const displayFont = localFont\(\{([\s\S]*?)\}\);/)?.[1] ?? "";
  assert.match(display, /instrument-serif\.woff2/);
  assert.match(display, /instrument-serif-italic\.woff2/);
  assert.doesNotMatch(display, /preload: false/);
  assert.match(display, /display: "swap"/);
});
