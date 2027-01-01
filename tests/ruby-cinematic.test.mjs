import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import { wallColumns } from "../app/components/cinematic/work-wall-layout.ts";
const source = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("Folio homepage keeps the founder chapter separate from the Virtual Studio", async () => {
  const home = await source("app/agency-home.tsx");
  for (const chapter of ["folio-hero", 'id="services"', 'id="contact"']) assert.ok(home.includes(chapter));
  assert.ok(home.includes("<PortfolioSection />"));
  assert.ok(home.includes("<HeroProjectStage "));
  assert.ok(home.includes("<HomePricingSection />"));
  assert.ok(home.includes("<ProcessSection />"));
  assert.ok(home.includes("<HomeFaqSection />"));
  assert.ok(!home.includes("<BrandFilmSection />"));
  assert.doesNotMatch(home, /<RubyMotion|<CinematicMedia|<HarbourPlate/);
  assert.ok(home.includes("Websites built to generate more enquiries."));
  assert.ok(home.indexOf("<PortfolioSection />") < home.indexOf('id="services"'));
  assert.ok(home.indexOf("<StudioAbout ") < home.indexOf("<HomePricingSection />"));
  assert.ok(home.indexOf("<HomePricingSection />") < home.indexOf("<ProcessSection />"));
  assert.ok(home.indexOf("<ProcessSection />") < home.indexOf("<HomeStudioFeature />"));
  assert.doesNotMatch(home, /cinema-film-drawer|Original AI-generated harbour study|<LogoReveal|VirtualStudioPreview|processSteps/);
});

test("the shared Folio base loads before motion and shares filled-action tokens", async () => {
  const [identity, layout] = await Promise.all([source("app/globals.css"), source("app/layout.tsx")]);
  const imports = [...layout.matchAll(/^import "\.\/(?:styles\/)?[^"]+\.css";$/gm)].map((match) => match[0]);
  assert.deepEqual(imports, ['import "./globals.css";', 'import "./motion.css";']);
  assert.match(identity, /background: var\(--solid\);\s*color: var\(--on-solid\);/);
  // Headline emphasis keeps the heading face (no synthetic italic of the sans) and takes the accent colour.
  assert.match(identity, /\) em,[^}]*font-style: normal;[^}]*color: var\(--accent\);/);
});

test("shared About chapter uses the supplied founder portrait", async () => {
  const about = await source("app/components/studio/StudioAbout.tsx");
  assert.match(about, /import founderPortrait from "\.\/founder-portrait\.png"/);
  assert.match(about, /src=\{founderPortrait\}/);
  assert.match(about, /alt="Abubakar Asif — Founder and Lead Developer at AB Web Studio, Sydney"/);
  assert.ok((await stat(new URL("../app/components/studio/founder-portrait.png", import.meta.url))).size > 0);
});

test("hero work wall shows every real case study, decoratively, with a working pause", async () => {
  const [wall, styles] = await Promise.all([source("app/components/cinematic/HeroWorkWall.tsx"), source("app/components/cinematic/work-wall.css")]);
  assert.match(wall, /wallColumns<Project>\(projects\)/);
  assert.match(wall, /<ProjectArtwork[^>]*decorative/);
  assert.match(wall, /aria-hidden="true"/);
  assert.doesNotMatch(wall, /<Link|<a /, "the decorative wall must hold no focusable elements");
  assert.match(wall, /<TickerToggle className="work-wall-control"/);
  // Motion is gated on the ready pause control and disabled under reduced motion.
  assert.match(styles, /\.work-first-hero:has\(> \.work-wall-control\[data-ready\]\)/);
  assert.match(styles, /\.work-first-hero:has\(> \.work-wall-control\[aria-pressed="true"\]\)[^{]*\{ animation-play-state: paused; \}/);
  assert.match(styles, /prefers-reduced-motion: no-preference/);
  // Two identical copies need a trailing gap so translating by -50% loops without a jump.
  assert.match(styles, /\.work-wall-column \{[^}]*gap: var\(--wall-gap\);[^}]*padding: 0 0 var\(--wall-gap\);/);
  const columns = wallColumns(["0", "1", "2", "3", "4", "5", "6"], 3);
  assert.deepEqual(columns, [["0", "3", "6"], ["1", "4"], ["2", "5"]]);
  assert.equal(columns.flat().length, 7, "every case study appears exactly once per copy");
});

test("Folio motion stops and releases the optional canvas when reduced motion is requested", async () => {
  const [plate, scene, motion] = await Promise.all([source("app/components/folio/HarbourPlate.tsx"), source("app/components/folio/harbour-scene.ts"), source("app/motion.css")]);
  assert.match(motion, /@media \(prefers-reduced-motion: no-preference\)[\s\S]*?\.folio-arrival/);
  assert.match(plate, /motion\.addEventListener\("change", reconcile\)/);
  assert.match(plate, /if \(!permitted\(\)\) \{\s*scene\?\.dispose\(\)/);
  assert.match(scene, /cancelAnimationFrame/);
  assert.match(scene, /removeEventListener/);
});

test("V3 mounts documented real-footage derivatives instead of the archived AI study", async () => {
  const [media, provenance] = await Promise.all([source("app/components/cinematic/CinematicMedia.tsx"), source("docs/cinematic-footage.md")]);
  assert.ok(media.includes('const base = "/cinematic/sydney-ruby-v3"'));
  assert.doesNotMatch(media, /sydney-night-v1/);
  for (const id of ["26580902", "37264008", "27617055"]) assert.ok(provenance.includes(id));
  assert.ok(provenance.includes("https://www.pexels.com/license/"));
  assert.ok(provenance.includes("sydney-ruby-v3"), "mounted V3 processing must have provenance");
  for (const variant of ["desktop", "mobile"]) {
    for (const extension of ["mp4", "webm"]) {
      const asset = await stat(new URL(`../public/cinematic/sydney-ruby-v3-${variant}-lite.${extension}`, import.meta.url));
      assert.ok(asset.size > 10000 && asset.size < (variant === "mobile" ? 500000 : 950000));
    }
  }
});
