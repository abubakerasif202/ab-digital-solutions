import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const size = async (path) => (await stat(new URL(`../public/${path}`, import.meta.url))).size;

test("the home hero preloads the same responsive plate used by its CSS", async () => {
  const [route, hints, css] = await Promise.all([read("app/page.tsx"), read("app/components/HomeHeroPreloads.tsx"), read("app/components/cinematic/work-wall.css")]);
  assert.match(route, /<HomeHeroPreloads \/>/);
  const mobile = "/cinematic/sydney-plate-harbour-mobile.webp";
  const desktop = "/cinematic/sydney-plate-harbour-desktop.webp";
  assert.ok(css.indexOf(desktop) < css.indexOf(mobile) && css.includes(desktop) && css.includes(mobile));
  for (const [asset, media] of [[mobile, "(max-width: 900px)"], [desktop, "(width > 900px)"]]) {
    assert.ok(hints.includes(`<link rel="preload" as="image" fetchPriority="high" media="${media}" href="${asset}" />`));
  }
  assert.ok(await size(mobile.slice(1)) <= 45_000);
  assert.ok(await size(desktop.slice(1)) <= 110_000);
  assert.ok(await size("cinematic/sydney-plate-harbour.webp"));
});
