import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the non-critical italic accent is not preloaded and keeps font swap", async () => {
  const layout = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
  const accent = layout.match(/const accentFont = Instrument_Serif\(\{([\s\S]*?)\}\);/)?.[1] ?? "";
  assert.match(accent, /preload: false/);
  assert.match(accent, /display: "swap"/);
});
