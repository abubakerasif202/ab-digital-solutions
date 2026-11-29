import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import { wallColumns } from "../app/components/cinematic/work-wall-layout.ts";
const source = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("ruby homepage keeps the founder chapter separate from the Virtual Studio", async () => {
  const home = await source("app/agency-home.tsx");
  for (const chapter of ["home-hero", "ruby-services", "ruby-contact"]) assert.ok(home.includes(chapter));
  assert.ok(home.includes("<PortfolioSection />"));
  assert.ok(home.includes("<HeroWorkWall />"));
  assert.ok(home.includes("<ProcessSection />"));
  assert.ok(!home.includes("<BrandFilmSection />"));
  assert.doesNotMatch(home, /<RubyMotion|<CinematicMedia/);
  assert.ok(home.includes("Real business growth."));
  assert.ok(home.indexOf("<StudioAbout ") > home.indexOf("<ProcessSection />"));
  assert.ok(home.indexOf("<StudioAbout ") < home.indexOf("<HomeStudioFeature />"));
  assert.ok(home.indexOf("<PortfolioSection />") < home.indexOf('id="services"'));
  assert.doesNotMatch(home, /cinema-film-drawer|Original AI-generated harbour study|<LogoReveal|VirtualStudioPreview|processSteps/);
});

test("studio identity layer loads last with AA-safe ruby actions and serif-only accents", async () => {
  const [identity, layout] = await Promise.all([source("app/styles/studio-identity.css"), source("app/layout.tsx")]);
  const imports = [...layout.matchAll(/^import "\.\/(?:styles\/)?[^"]+\.css";$/gm)].map((match) => match[0]);
  assert.equal(imports.at(-1), 'import "./styles/studio-identity.css";');
  assert.match(identity, /background: var\(--ruby\);\s*color: var\(--ruby-on\);/);
  assert.match(identity, /\) em \{\s*font-family: var\(--accent-serif\) !important;\s*font-style: italic;/);
});

test("shared About chapter uses the supplied founder portrait", async () => {
  const about = await source("app/components/studio/StudioAbout.tsx");
  assert.match(about, /import founderPortrait from "\.\/founder-portrait\.png"/);
  assert.match(about, /src=\{founderPortrait\}/);
  assert.match(about, /alt="Abubakar Asif in a black suit"/);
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

test("ruby palette and progressive motion have an explicit reduced-motion fallback", async () => {
  const [styles, motion, layout, kinetic, shared, home] = await Promise.all([source("app/styles/ruby-cinematic.css"), source("app/components/cinematic/RubyMotion.tsx"), source("app/layout.tsx"), source("app/styles/ruby-kinetic.css"), source("app/styles/ruby-shared.css"), source("app/page.tsx")]);
  // Preserve the near-black and gilt surfaces while using the shared ruby tokens.
  for (const color of ["#0a0908", "var(--ruby)", "var(--ruby-deep)", "var(--gold-text-dark)"]) assert.ok((styles + shared).toLowerCase().includes(color), color);
  for (const retired of ["#e32655", "#9b1535", "#e5c59a"]) assert.ok(!styles.toLowerCase().includes(retired), retired);
  assert.ok(styles.includes("prefers-reduced-motion: reduce"));
  assert.ok(kinetic.includes("@supports (animation-timeline: view())"));
  assert.ok(motion.includes("cancelAnimationFrame"));
  assert.ok(motion.includes("removeEventListener"));
  assert.ok(motion.includes("prefers-reduced-motion: reduce"));
  assert.ok(layout.indexOf('"./styles/ruby-shared.css"') > layout.indexOf('"./styles/cinematic-shared.css"'));
  assert.ok(home.indexOf('"./styles/ruby-cinematic.css"') > home.indexOf('"./styles/cinematic.css"'));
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
