import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the scope estimator only quotes figures published in app/pricing.ts", async () => {
  const [estimator, { pricingGuideRanges, LARGER_PLATFORM_RANGE }] = await Promise.all([
    read("app/components/home/ScopeEstimator.tsx"),
    import("../app/pricing.ts"),
  ]);
  assert.match(estimator, /import \{ LARGER_PLATFORM_RANGE, pricingGuideRanges \} from "\.\.\/\.\.\/pricing";/);
  // No price literal may live in the estimator: "$" followed by a digit only appears in budget band names.
  const priceLiterals = [...estimator.matchAll(/"\$\d[^"]*"/g)].map(([literal]) => literal.slice(1, -1));
  const { BUDGET_OPTIONS } = await import("../app/contact-options.ts");
  for (const literal of priceLiterals) assert.ok(BUDGET_OPTIONS.includes(literal), `${literal} is not an offered budget band`);
  // The larger-platform figure is shared with the published guide note, so they cannot drift.
  assert.ok(pricingGuideRanges.some(([, , note]) => note.includes(LARGER_PLATFORM_RANGE)));
  assert.doesNotMatch(estimator, /\bAI\b/, "the estimator is a published-range calculator, not an AI tool");
});

test("a ?budget= link only preselects an offered budget band", async () => {
  const form = await read("app/components/ContactForm.tsx");
  assert.match(form, /get\("budget"\)/);
  assert.match(form, /\(BUDGET_OPTIONS as readonly string\[\]\)\.includes\(requested\)/);
});

test("the hero map credits OpenStreetMap and its decorative layers stay out of the accessibility tree", async () => {
  const [home, currents, buildLog, svg] = await Promise.all([
    read("app/agency-home.tsx"),
    read("app/components/home/HeroCurrents.tsx"),
    read("app/components/home/BuildLog.tsx"),
    read("public/hero/sydney-waterways.svg"),
  ]);
  assert.match(home, /Map data © <a href="https:\/\/www\.openstreetmap\.org\/copyright"/);
  assert.match(home, /<div className="hero-console-backdrop" aria-hidden="true">/);
  // Eager: the map is 9 KB gzipped and, as the largest painted image, it is the LCP candidate.
  assert.match(home, /src="\/hero\/sydney-waterways\.svg" alt="" width=\{700\} height=\{799\} decoding="async" \/>/);
  assert.match(currents, /aria-hidden="true"/);
  assert.match(buildLog, /className="build-log" aria-hidden="true"/);
  assert.match(svg, /OpenStreetMap contributors, ODbL/);
  assert.ok(svg.length < 40_000, "the static map stays small");
});

test("the build log states only facts drawn from the registries", async () => {
  const log = await read("app/components/home/BuildLog.tsx");
  assert.match(log, /\$\{projects\.length\} case studies/);
  assert.match(log, /\$\{servicePages\.length\} services/);
  // No performance scores, percentages or uptime claims in decorative panels.
  assert.doesNotMatch(log, /\d+\s*%|\/100|PageSpeed|Lighthouse|uptime/i);
});

test("featured project cards label live sites from the registry and invent no metrics", async () => {
  const [stage, scenes] = await Promise.all([read("app/components/home/HeroProjectStage.tsx"), read("app/components/home/project-scenes.ts")]);
  assert.match(scenes, /live: project\.destination === undefined/);
  assert.match(stage, /selectedProject\.live \? "Live" : "Showcase"/);
  assert.doesNotMatch(stage, /PageSpeed|Enquiries|\+\d+%/);
});
