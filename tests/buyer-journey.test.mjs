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

test("homepage hero focuses on custom/store/AI CTAs while starter pricing lives in Services", async () => {
  const [home, portfolio] = await Promise.all([source("app/agency-home.tsx"), source("app/components/PortfolioSection.tsx")]);
  // Owner-approved homepage (10 December 2026, AI Studio revision), refined so hero CTAs stay focused on primary offers.
  assert.ok(home.includes("Custom websites, online stores and AI apps."));
  assert.ok(home.includes("Designed and built in Sydney for Australian businesses."));
  assert.doesNotMatch(home, /folio-hero-offer/);
  assert.match(home, /Starter websites for small businesses from \{STARTER_PRICE\}/);
  assert.match(home, /href="\/guides\/website-cost-australia#starter-websites"/);
  assert.match(home, /href="\/services\/small-business-website-design"/);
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
  assert.ok(studio.includes("Explore nine rooms in 3D. Open a client project in the gallery or visit the lounge to talk through your own website."));
  assert.match(chrome, /aria-label=\{menuOpen \? "Close menu" : "Open menu"\}/);
});

test("Ruby Noir homepage scope and shared palette maintain WCAG contrast", async () => {
  const { folio } = await import("../app/folio.ts");
  const [globals, home, work, enquiry] = await Promise.all(["app/globals.css", "app/styles/folio-home.css", "app/styles/folio-work.css", "app/styles/folio-enquiry.css"].map(source));
  // Owner choice, 10 December 2026. app/folio.ts mirrors the CSS tokens for metadata and social images.
  assert.deepEqual([folio.ink, folio.inkSoft, folio.paper, folio.champagne, folio.teal], ["#061416", "#0C2226", "#EAF2EF", "#D8B77D", "#2BD3C6"]);
  for (const [name, hex] of [["ink", folio.ink], ["ink-soft", folio.inkSoft], ["paper", folio.paper], ["champagne", folio.champagne], ["teal", folio.teal], ["on-teal", folio.onTeal], ["teal-text-paper", folio.tealTextPaper]]) {
    assert.ok(globals.includes(`--${name}: ${hex};`), `--${name} matches folio.ts`);
  }
  assert.match(await source("app/styles/ruby-noir.css"), /--noir-ink: #0A090A;/);
  // Home replaces the surface colours, not the shared metadata or other routes.
  for (const [name, hex] of [["ink", "var(--noir-ink)"], ["ink-soft", "#171416"], ["paper", "#FAF6F0"], ["ink-muted", "#BDB5B3"], ["gold", "var(--champagne)"], ["teal", "var(--gold)"]]) {
    assert.ok(home.includes(`--${name}: ${hex};`), `.gilt-home defines --${name}: ${hex}`);
  }
  const luminance = (hex) => hex.slice(1).match(/../g).map((part) => {
    const v = parseInt(part, 16) / 255;
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  }).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
  const ratio = (a, b) => { const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (light + .05) / (dark + .05); };
  assert.ok(ratio("#EAF2EF", "#061416") >= 4.5, "paper on homepage ink");
  for (const surface of ["#061416", "#0A1D21", "#10272B", "#03201E"]) {
    for (const text of ["#A8BEBA", "#B6ADA0", "#C9A45C"]) {
      assert.ok(ratio(text, surface) >= 4.5, text + " on " + surface);
    }
  }
  for (const background of ["#0A090A", "#171416"]) {
    for (const text of ["#FAF6F0", "#BDB5B3", "#D8B77D"]) {
      assert.ok(ratio(text, background) >= 4.5, `${text} on ${background}`);
    }
  }
  assert.ok(ratio("#03201E", "#2BD3C6") >= 4.5, "dark text on the teal primary CTA");
  assert.ok(ratio("#03201E", "#5FE2D7") >= 4.5, "dark text on the teal hover state");
  assert.ok(ratio("#0A6963", "#EAF2EF") >= 4.5, "deep teal text on paper");
  assert.ok(ratio("#EAF2EF", "#0A6963") >= 4.5, "paper text on the deep teal paper CTA");
  assert.ok(ratio("#6B4B16", "#EAF2EF") >= 4.5, "gold text on paper");
  assert.match(home, /\.folio-ticker \{[^}]*color: var\(--paper\);[^}]*background: var\(--ink-soft\);/);
  assert.match(home, /\.home-work-card-link:focus-visible \{ outline-color: var\(--gold\); \}/);
  assert.doesNotMatch([globals, home, work, enquiry].join("\n"), /--(saffron|violet|coral)\b/, "retired accent tokens stay out of the live stylesheets");
  // Owner's revision (10 December 2026): ruby returns as the project CTA colour (header, hero, mobile).
  assert.ok(ratio("#FFF8F4", "#B3122E") >= 4.5, "light text on the ruby header CTA");
  assert.ok(ratio("#FFF8F4", "#CC1939") >= 4.5, "light text on the ruby hover state");
  // Every ruby fill carries the verified light text.
  for (const block of [globals, home].join("\n").match(/\{[^{}]*background: var\(--ruby[^{}]*\}/g) ?? []) {
    if (/\bcolor:/.test(block)) assert.match(block, /color: var\(--on-ruby/, `ruby fill pairs with --on-ruby: ${block.slice(0, 80)}`);
  }
});
