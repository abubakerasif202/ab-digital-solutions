import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { buyerGoals, findProject, projectEnquiryLabel, projects, projectsForGoal } from "../app/project-data.ts";
import { pricingGuideRanges } from "../app/services/landing-data.ts";

const source = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("every project can be found by a documented buyer goal", () => {
  assert.deepEqual(buyerGoals.map(({ id }) => id), ["enquiries", "products", "bookings", "operations"]);
  assert.equal(projects.length, 19);
  for (const project of projects) assert.ok(project.goals.length > 0, `${project.slug} has no goal`);
  const slugs = (goal) => projectsForGoal(goal).map(({ slug }) => slug).sort();
  assert.deepEqual(slugs("bookings"), ["gala-rentals", "hf-removals-adelaide", "on-call-trailers"]);
  assert.deepEqual(slugs("products"), ["adelaide-wholesale-tyres", "fresh-stop"]);
  assert.deepEqual(slugs("operations"), ["247-inventory-system"]);
  assert.ok(slugs("enquiries").includes("mrk-removals-adelaide"));
  // Order enquiries and applications are never presented as payment or booking engines.
  assert.match(buyerGoals.find(({ id }) => id === "products").description, /order enquiry rather than taking payment/);
  assert.ok(!findProject("maple-rentals").goals.includes("bookings"));
});

test("case study enquiries are worded for the kind of project", () => {
  assert.equal(projectEnquiryLabel(findProject("mrk-removals-adelaide")), "Discuss a website like this");
  assert.equal(projectEnquiryLabel(findProject("247-inventory-system")), "Discuss a system like this");
});

test("MRK explains how the first screen serves a caller and a written-quote request", () => {
  const mrk = findProject("mrk-removals-adelaide");
  assert.match(mrk.solution, /ready to call/);
  assert.match(mrk.solution, /in writing/);
});

test("homepage hero presents conversion-focused headline, starter price link and real project stage", async () => {
  const [home, portfolio, pricing] = await Promise.all([
    source("app/agency-home.tsx"),
    source("app/components/PortfolioSection.tsx"),
    source("app/components/HomePricingSection.tsx"),
  ]);
  assert.ok(home.includes("Websites built to generate more enquiries."));
  assert.ok(home.includes("I design and build custom websites, online stores and business software for Australian businesses."));
  assert.match(home, /Starter websites from \{STARTER_PRICE\}/);
  assert.match(home, /href="#pricing"/);
  assert.match(home, /Get a free quote/);
  assert.match(home, /Explore my work/);
  assert.ok(home.indexOf("home-hero-intro") < home.indexOf("<HeroProjectStage"), "intro and actions come before the project stage");
  assert.match(pricing, /href="\/guides\/website-cost-australia#starter-websites"/);
  assert.match(portfolio, /href=\{`\/work\?goal=\$\{goal\.id\}`\}/);
});

test("the starter price anchor exists and states how scope is confirmed", async () => {
  const view = await source("app/services/LandingPageView.tsx");
  assert.match(view, /"starter-websites"/);
  const [, price, scope] = pricingGuideRanges[0];
  assert.equal(price, "From $500 AUD");
  assert.match(scope, /fixed-price written proposal/);
});

test("both enquiry forms explain the next step and carry an editable project reference", async () => {
  const form = await source("app/components/ContactForm.tsx");
  assert.ok(form.includes("We’ll review your brief and suggest a next step. You’ll receive the scope and price in writing before work begins."));
  assert.ok(form.includes("Request a free quote"));
  assert.match(form, /name="projectReference"/);
});

test("the studio entry and mobile menu use accessible labels", async () => {
  const [studio, chrome] = await Promise.all([source("app/studio/StudioExperience.tsx"), source("app/site-chrome.tsx")]);
  assert.ok(studio.includes("Explore nine rooms in 3D. Open a client project in the gallery or visit the lounge to talk through your own website."));
  assert.match(chrome, /aria-label=\{menuOpen \? "Close menu" : "Open menu"\}/);
});

test("Deep Midnight Navy + Brand Blue design system maintains WCAG 2.2 AA contrast across all pairs", async () => {
  const { folio } = await import("../app/folio.ts");
  const [globals, home, work, enquiry] = await Promise.all([
    "app/globals.css",
    "app/styles/folio-home.css",
    "app/styles/folio-work.css",
    "app/styles/folio-enquiry.css",
  ].map(source));
  assert.deepEqual(
    [folio.brand, folio.brandHover, folio.brandActive, folio.brandOnDark, folio.heading, folio.body, folio.secondary, folio.bg, folio.bgAlt, folio.bgTint, folio.darkBg, folio.darkSurface, folio.darkSecondary],
    ["#2563EB", "#1D4ED8", "#1E40AF", "#60A5FA", "#F8FAFC", "#CBD5E1", "#94A3B8", "#0B1120", "#111A2E", "#101E38", "#070C17", "#162238", "#CBD5E1"],
  );
  for (const [name, hex] of [
    ["brand", folio.brand],
    ["brand-hover", folio.brandHover],
    ["brand-active", folio.brandActive],
    ["brand-on-dark", folio.brandOnDark],
    ["heading", folio.heading],
    ["body", folio.body],
    ["secondary", folio.secondary],
    ["bg", folio.bg],
    ["bg-alt", folio.bgAlt],
    ["bg-tint", folio.bgTint],
    ["dark-bg", folio.darkBg],
    ["dark-surface", folio.darkSurface],
    ["border", folio.border],
    ["border-input", folio.inputBorder],
    ["success", folio.success],
    ["error", folio.error],
    ["warning", folio.warning],
  ]) {
    assert.ok(globals.includes(`--${name}: ${hex};`), `--${name} matches folio.ts`);
  }
  const luminance = (hex) => hex.slice(1).match(/../g).map((part) => {
    const v = parseInt(part, 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
  };
  // Text pairs (4.5:1 AA normal text)
  const textPairs = [
    [folio.heading, folio.bg],
    [folio.heading, folio.bgAlt],
    [folio.heading, folio.bgTint],
    [folio.heading, folio.darkSurface],
    [folio.body, folio.bg],
    [folio.body, folio.bgAlt],
    [folio.body, folio.bgTint],
    [folio.body, folio.darkSurface],
    [folio.secondary, folio.bg],
    [folio.secondary, folio.bgAlt],
    [folio.secondary, folio.bgTint],
    [folio.secondary, folio.darkSurface],
    [folio.brandOnDark, folio.bg],
    [folio.brandOnDark, folio.bgAlt],
    [folio.brandOnDark, folio.bgTint],
    [folio.brandOnDark, folio.darkSurface],
    [folio.brandOnDark, folio.brandSubtle],
    ["#FFFFFF", folio.brand],
    ["#FFFFFF", folio.brandHover],
    ["#FFFFFF", folio.brandActive],
    [folio.darkText, folio.darkBg],
    [folio.darkSecondary, folio.darkBg],
    [folio.darkSecondary, folio.darkSurface],
    [folio.brandOnDark, folio.darkBg],
    [folio.success, folio.bg],
    [folio.error, folio.bg],
    [folio.warning, folio.bg],
    ["#A7F3D0", "#0B2922"],
    ["#FECACA", "#2D1419"],
  ];
  for (const [fg, bg] of textPairs) {
    assert.ok(ratio(fg, bg) >= 4.5, `${fg} on ${bg} is ${ratio(fg, bg).toFixed(2)}:1 (< 4.5:1)`);
  }
  // Input border non-text contrast (3:1 AA UI component boundary)
  for (const bg of [folio.bg, folio.bgAlt, folio.bgTint, folio.darkSurface]) {
    assert.ok(ratio(folio.inputBorder, bg) >= 3.0, `input border on ${bg} is ${ratio(folio.inputBorder, bg).toFixed(2)}:1 (< 3.0:1)`);
  }
  assert.doesNotMatch([globals, home, work, enquiry].join("\n"), /--(saffron|violet|coral)\b/, "retired accent tokens stay out");
});
