import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { buyerGoals, findProject, projectEnquiryLabel, projects, projectsForGoal } from "../app/project-data.ts";
import { pricingGuideRanges } from "../app/services/landing-data.ts";

const source = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("every project can be found by a documented buyer goal", () => {
  assert.deepEqual(buyerGoals.map(({ id }) => id), ["enquiries", "bookings", "products", "operations"]);
  assert.equal(projects.length, 20);
  for (const project of projects) assert.ok(project.goals.length > 0, `${project.slug} has no goal`);
  const slugs = (goal) => projectsForGoal(goal).map(({ slug }) => slug).sort();
  assert.deepEqual(slugs("bookings"), ["gala-rentals", "hf-removals-adelaide", "on-call-trailers"]);
  assert.deepEqual(slugs("products"), ["adelaide-wholesale-tyres", "fresh-stop", "pept-up-labs"]);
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

test("homepage hero carries the direct Gilt & Ruby presentation, linked starter price and signature project stage", async () => {
  const [home, portfolio] = await Promise.all([source("app/agency-home.tsx"), source("app/components/PortfolioSection.tsx")]);
  assert.ok(home.includes("Websites, online stores and AI apps."));
  assert.ok(home.includes("Designed and built in Sydney for Australian businesses."));
  assert.match(home, /href="\/guides\/website-cost-australia#starter-websites"[^>]*>\s*Websites from \{STARTER_PRICE\}/);
  assert.doesNotMatch(home, /BrandIntro|<HarbourPlate/);
  assert.ok(home.indexOf("gilt-hero-intro") < home.indexOf("<HeroProjectStage"), "intro and actions come before the project stage");
  assert.match(await source("app/components/home/project-scenes.ts"), /projects\.map\(/);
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
  assert.match(form, /name="projectReference"/);
});

test("the studio entry and mobile menu use the new wording", async () => {
  const [studio, chrome] = await Promise.all([source("app/studio/StudioExperience.tsx"), source("app/site-chrome.tsx")]);
  assert.ok(studio.includes("Walk through nine spaces, explore client projects in the gallery, or head to the consultation lounge to plan your own."));
  assert.match(chrome, /aria-label=\{menuOpen \? "Close menu" : "Open menu"\}/);
});

test("Gilt & Ruby homepage scope and shared Folio palette maintain WCAG contrast without experimental colours", async () => {
  const { folio } = await import("../app/folio.ts");
  const [globals, home, work, enquiry] = await Promise.all(["app/globals.css", "app/styles/folio-home.css", "app/styles/folio-work.css", "app/styles/folio-enquiry.css"].map(source));
  assert.deepEqual([folio.ink, folio.inkSoft, folio.paper, folio.champagne, folio.ruby], ["#120C10", "#35121F", "#FFF6E9", "#D8B77D", "#A91E46"]);
  for (const [name, hex] of [["ink", folio.ink], ["ink-soft", folio.inkSoft], ["paper", folio.paper], ["champagne", folio.champagne], ["ruby", folio.ruby]]) {
    assert.ok(globals.includes(`--${name}: ${hex};`), `--${name} matches folio.ts`);
  }
  // Recovered Gilt & Ruby tokens scoped to `.gilt-home`
  for (const [name, hex] of [["ink", "#070708"], ["ink-soft", "#0F0F12"], ["paper", "#F4F1EA"], ["gold", "#C9A45C"], ["ruby", "#B3122E"], ["ruby-text-paper", "#9B111E"], ["gold-text-paper", "#73501C"]]) {
    assert.ok(home.includes(`--${name}: ${hex};`), `.gilt-home defines --${name}: ${hex}`);
  }
  const luminance = (hex) => hex.slice(1).match(/../g).map((part) => {
    const v = parseInt(part, 16) / 255;
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  }).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
  const ratio = (a, b) => { const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (light + .05) / (dark + .05); };
  assert.ok(ratio("#F4F1EA", "#070708") >= 4.5, "ivory on obsidian");
  assert.ok(ratio("#C9A45C", "#070708") >= 4.5, "gold on obsidian");
  assert.ok(ratio("#FFFFFF", "#B3122E") >= 4.5, "white on ruby primary CTA");
  assert.ok(ratio("#9B111E", "#F4F1EA") >= 4.5, "ruby text on paper");
  assert.ok(ratio("#73501C", "#F4F1EA") >= 4.5, "gold text on paper");
  assert.match(home, /\.folio-ticker \{[^}]*color: var\(--paper\);[^}]*background: var\(--ink-soft\);/);
  assert.match(home, /\.home-work-card:nth-child\(1\) \.home-work-card-link:focus-visible \{ outline-color: var\(--ruby\); \}/);
  assert.doesNotMatch([globals, home, work, enquiry].join("\n"), /--(saffron|violet|coral|aqua|cyan|teal)\b/);
});
