import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

test("the header reveal uses sub-10 KB density variants and retains the film asset", async () => {
  const css = await readFile(new URL("../app/styles/cinematic-home.css", import.meta.url), "utf8");
  assert.match(css, /image-set\(url\("\/brand\/ab-reveal-mark-bright-72.webp"\) 1x, url\("\/brand\/ab-reveal-mark-bright-144.webp"\) 2x\)/);
  for (const width of [72, 144]) {
    const { size } = await stat(new URL(`../public/brand/ab-reveal-mark-bright-${width}.webp`, import.meta.url));
    assert.ok(size < 10_000);
  }
  const { size } = await stat(new URL("../public/brand/ab-reveal-mark-bright.webp", import.meta.url));
  assert.ok(size > 0);
});
