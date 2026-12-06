// The work wall captions sit inside a half-opacity layer, so their own colour has to carry the contrast.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const BACKGROUND = [26, 21, 18]; // #1a1512, the rendered surface behind the captions

const luminance = (rgb) =>
  rgb
    .map((channel) => channel / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);

test("work wall captions reach 4.5:1 after the wall's own opacity", () => {
  const colour = read("app/components/cinematic/work-wall.css")
    .match(/\.work-wall-tile > span \{[^}]*?\n\s*color: rgba?\(([^)]+)\);/)[1]
    .split(/[ ,/]+/)
    .map(Number);
  const wallOpacity = Number(read("app/styles/cinematic-home.css").match(/\.home-hero \.work-wall \{ opacity: ([\d.]+)/)[1]);
  const alpha = (colour[3] ?? 1) * wallOpacity;
  const text = colour.slice(0, 3).map((channel, i) => channel * alpha + BACKGROUND[i] * (1 - alpha));
  const ratio = (luminance(text) + 0.05) / (luminance(BACKGROUND) + 0.05);
  assert.ok(ratio >= 4.5, `caption contrast is ${ratio.toFixed(2)}:1`);
});
