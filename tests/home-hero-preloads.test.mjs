import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const size = async (path) => (await stat(new URL(`../public/${path}`, import.meta.url))).size;

test("the SSR hero delivers the primary project preview eagerly and defers secondary assets", async () => {
  const [route, home, stage] = await Promise.all([
    read("app/page.tsx"),
    read("app/agency-home.tsx"),
    read("app/components/home/HeroProjectStage.tsx"),
  ]);
  const featured = await read("app/components/home/FeaturedProject.tsx");
  assert.match(home, /<HeroProjectStage\b/);
  assert.match(home, /from "\.\/components\/home\/FeaturedProject"/);
  assert.match(featured, /loading="eager"/);
  assert.match(featured, /fetchPriority=\{index === 0 \? "high" : "auto"\}/);
  assert.match(featured, /const slideSizes = "[^"]+vw/);
  assert.match(featured, /sizes=\{slideSizes\}/);
  assert.match(featured, /candidate\.sizes = slideSizes;/);
  assert.doesNotMatch(featured, /setInterval|requestIdleCallback|type="range"/);
  assert.match(featured, /if \(!running\) return;[\s\S]+window\.setTimeout[\s\S]+window\.clearTimeout\(timer\)/);
  // Preserve responsive loading coverage for the comparison stage retained on /work.
  assert.doesNotMatch(route, /HomeHeroPreloads/);
  assert.match(stage, /fetchPriority=\{displayedProject\.slug === items\[0\]\.slug \? "high" : "auto"\}/);
  assert.doesNotMatch(stage, /requestIdleCallback/);
  assert.match(stage, /prefers-reduced-motion: reduce/);
  assert.ok(await size("site/ab-digital-premium/assets/ab-portfolio-jufaja-homes.webp") > 0);
  assert.ok(await size("site/ab-digital-premium/assets/ab-portfolio-maple-rentals.jpg") > 0);
  assert.ok(await size("site/ab-digital-premium/assets/ab-portfolio-mrk-removals-adelaide.jpg") > 0);
});

test("the hero stage serves responsive image candidates, never the raw 2400px sources", async () => {
  const stage = await read("app/components/home/HeroProjectStage.tsx");
  assert.match(stage, /import \{ getImageProps \} from "next\/image"/);
  assert.match(stage, /const STAGE_SIZES = "[^"]+";/);
  // Every stage <img> takes its src from the shared responsive props.
  assert.doesNotMatch(stage, /src=\{displayedProject\.image\}/);
  assert.doesNotMatch(stage, /\?\? displayedProject\.image\}/);
  // The preloader must request the same candidate the stage will render.
  assert.match(stage, /loader\.sizes = candidate\.sizes;[\s\S]*loader\.srcset = candidate\.srcSet;[\s\S]*loader\.src = candidate\.src;/);
});
