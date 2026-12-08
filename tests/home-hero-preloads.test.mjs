import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const size = async (path) => (await stat(new URL(`../public/${path}`, import.meta.url))).size;

test("the SSR hero delivers one responsive, high-priority harbour plate", async () => {
  const [route, home, plate] = await Promise.all([read("app/page.tsx"), read("app/agency-home.tsx"), read("app/components/folio/HarbourPlate.tsx")]);
  assert.match(home, /<HarbourPlate \/>/);
  assert.doesNotMatch(route, /HomeHeroPreloads/);
  assert.match(plate, /<picture>[\s\S]*?<source media="\(max-width: 720px\)" srcSet="\/cinematic\/sydney-plate-harbour-mobile\.webp"/);
  assert.match(plate, /<img ref=\{poster\} src=\{`\$\{base\}-poster\.webp`\} width=\{1600\} height=\{900\} fetchPriority="high"/);
  assert.match(plate, /const base = "\/cinematic\/sydney-ruby-v3"/);
  assert.ok(await size("cinematic/sydney-plate-harbour-mobile.webp") <= 45_000);
  assert.ok(await size("cinematic/sydney-ruby-v3-poster.webp") <= 115_000);
});
