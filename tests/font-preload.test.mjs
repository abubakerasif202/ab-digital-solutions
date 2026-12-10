import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("first-view headlines use the preloaded variable sans with font swap", async () => {
  const [layout, globals] = await Promise.all([
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  const sans = layout.match(/const sansFont = localFont\(\{([\s\S]*?)\}\);/)?.[1] ?? "";
  assert.match(sans, /schibsted-grotesk\.woff2/);
  assert.doesNotMatch(sans, /preload: false/);
  assert.match(sans, /display: "swap"/);
  // Teal & Champagne (10 Dec 2026): display text is the bold sans, so no serif face loads for headlines.
  assert.match(globals, /--font-display: var\(--font-sans\);/);
  assert.doesNotMatch(layout, /instrument-serif/);
});
