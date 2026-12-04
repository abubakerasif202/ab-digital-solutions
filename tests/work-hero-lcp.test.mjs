import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Production Lighthouse (4 Dec 2026, mobile /work, 3 of 4 runs): LCP 3.31 s on the hero lead
// paragraph, because the hero copy faded in from opacity 0 and Chrome does not report LCP for
// transparent text. Above-the-fold hero copy may move, but must never start invisible.
const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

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

test("the /work hero copy keeps its arrival motion without starting transparent", () => {
  const rule = css.match(/\.work-index-hero \[data-reveal\] \{\s*animation:\s*([\w-]+)/);
  assert.ok(rule, "the /work hero keeps an arrival animation");
  const frames = keyframes(rule[1]);
  assert.match(frames, /transform:\s*translateY/);
  assert.doesNotMatch(frames, /opacity:\s*0(\.\d+)?\s*;/);
});

test("the homepage hero copy follows the same rule", () => {
  const rule = css.match(/\.hero \[data-reveal\] \{\s*animation:\s*([\w-]+)/);
  assert.ok(rule);
  assert.doesNotMatch(keyframes(rule[1]), /opacity/);
});
