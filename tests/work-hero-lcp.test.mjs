import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Production Lighthouse (4 Dec 2026, mobile /work, 3 of 4 runs): LCP 3.31 s on the hero lead
// paragraph, because the hero copy faded in from opacity 0 and Chrome does not report LCP for
// transparent text. Above-the-fold hero copy may move, but must never start invisible.
const css = await readFile(new URL("../app/motion.css", import.meta.url), "utf8");

function keyframes(name) {
  const start = css.indexOf(`@keyframes ${name} {`);
  assert.ok(start >= 0, `@keyframes ${name} exists`);
  let depth = 0;
  for (let index = css.indexOf("{", start); index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}" && --depth === 0) return css.slice(start, index + 1);
  }
  throw new Error(`unterminated @keyframes ${name}`);
}

test("both hero copies have arrival motion without starting transparent", async () => {
  for (const [path, className] of [["components/WorkIndexBody.tsx", "work-index-hero"], ["agency-home.tsx", "folio-hero-copy"]]) {
    const source = await readFile(new URL(`../app/${path}`, import.meta.url), "utf8");
    assert.match(source, new RegExp(`className="[^"]*${className}[^"]*folio-arrival`, "m"));
  }
  const rule = css.match(/\.folio-arrival\s*\{\s*animation:\s*([\w-]+)/);
  assert.ok(rule, "both heroes keep an arrival animation");
  const frames = keyframes(rule[1]);
  assert.match(frames, /translate:/);
  assert.doesNotMatch(frames, /opacity/);
});
