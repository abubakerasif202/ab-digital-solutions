// Regression tests for pricing, portfolio totals, enquiry attribution, local SEO metadata,
// structured data and internal links.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

import { BUDGET_OPTIONS, LEGACY_BUDGET_OPTIONS, budgetNote, contactScopeNote } from "../app/contact-options.ts";
import { STARTER_PRICE } from "../app/pricing.ts";
import {
  attributionLines,
  captureAttribution,
  readAttribution,
  sanitizeAttribution,
} from "../app/lib/enquiry-attribution.ts";
import { APPROVED_CAMPAIGNS, attributionLabel } from "../app/lib/analytics-labels.ts";
import { projects } from "../app/project-data.ts";
import { servicePages } from "../app/services/service-data.ts";
import { allLandingPages, landingPages, landingPath } from "../app/services/landing-data.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

function sources(dir) {
  return readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function memoryStorage() {
  const items = new Map();
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
}

test("budget bands are the shared project ranges, and older values stay known", () => {
  assert.deepEqual([...BUDGET_OPTIONS], [
    "Under $1,000", "$1,000–$2,000", "$2,000–$4,000", "$4,000–$8,000", "$8,000–$15,000", "$15,000+", "Not sure — discuss my project",
  ]);
  assert.deepEqual([...LEGACY_BUDGET_OPTIONS], ["$500–$2,000", "$8,000+", "Not sure yet"]);
  assert.match(budgetNote, /project budgets, not fixed packages/);
});

test("the starter price is $500 AUD and is written in one place", () => {
  assert.equal(STARTER_PRICE, "$500 AUD");
  for (const file of sources("app")) {
    if (file === "app/pricing.ts") continue;
    assert.doesNotMatch(read(file), /\$500 AUD/, `${file} hardcodes the starter price`);
  }
  assert.ok(read("public/llms.txt").includes(`start from ${STARTER_PRICE}`));
  const hero = read("app/agency-home.tsx");
  assert.doesNotMatch(hero, /Starter websites from \{STARTER_PRICE\}/);
  assert.ok(hero.includes("Starter websites for small businesses from {STARTER_PRICE}, with tailored solutions for custom websites, e-commerce and advanced business systems."));
});

test("portfolio totals come from the registry", () => {
  const llms = read("public/llms.txt");
  assert.equal(Number(llms.match(/Selected Portfolio: (\d+) digital projects/)?.[1]), projects.length);
  assert.equal(new Set(projects.map((project) => project.slug)).size, projects.length);
  for (const file of sources("app")) {
    assert.doesNotMatch(read(file), /\b\d{2} (case studies|projects)\b/i, `${file} hardcodes a portfolio total`);
  }
});

test("a Google Business Profile visit is kept for the enquiry, with its landing page", () => {
  const storage = memoryStorage();
  captureAttribution({ search: "?utm_source=google&utm_medium=organic&utm_campaign=gbp-booking", pathname: "/contact" }, storage, {});
  const expected = { source: "google", medium: "organic", campaign: "gbp-booking", landingPage: "/contact" };
  assert.deepEqual(readAttribution(storage), expected);
  // A later internal page view does not overwrite the campaign visit.
  captureAttribution({ search: "", pathname: "/work" }, storage, {});
  assert.deepEqual(readAttribution(storage), expected);
});

test("a campaign visit replaces an earlier visit that had no campaign", () => {
  const storage = memoryStorage();
  captureAttribution({ search: "", pathname: "/" }, storage, {});
  assert.deepEqual(readAttribution(storage), { landingPage: "/" });
  captureAttribution({ search: "?utm_source=google&utm_campaign=gbp", pathname: "/contact" }, storage, {});
  assert.deepEqual(readAttribution(storage), { source: "google", campaign: "gbp", landingPage: "/contact" });
});

test("Do Not Track and Global Privacy Control stop capture, and blocked storage is harmless", () => {
  for (const signals of [{ doNotTrack: "1" }, { globalPrivacyControl: true }]) {
    const storage = memoryStorage();
    captureAttribution({ search: "?utm_source=google", pathname: "/" }, storage, signals);
    assert.deepEqual(readAttribution(storage), {});
  }
  const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  assert.doesNotThrow(() => captureAttribution({ search: "?utm_source=google", pathname: "/" }, blocked, {}));
  assert.deepEqual(readAttribution(blocked), {});
});

test("attribution values are limited and stripped of anything that could be contact details", () => {
  assert.deepEqual(sanitizeAttribution({
    source: "google\nBcc: x@example.com",
    medium: "jane@example.com",
    campaign: "0400 000 000",
    content: "x".repeat(81),
    term: "greystanes web design",
    landingPage: "https://evil.example/",
    extra: "ignored",
  }), { term: "greystanes web design" });
  for (const junk of [null, undefined, "utm", 4, []]) assert.deepEqual(sanitizeAttribution(junk), {});
  assert.deepEqual(attributionLines({}), []);
  assert.deepEqual(attributionLines({ source: "google", landingPage: "/contact" }), [
    "Source: google", "Landing page: /contact",
  ]);
});

test("the two profile campaigns are approved for measurement", () => {
  assert.deepEqual([...APPROVED_CAMPAIGNS], ["gbp", "gbp-booking"]);
  assert.equal(
    attributionLabel("", "?utm_source=google&utm_medium=organic&utm_campaign=gbp", "https://www.abwebstudio.com.au"),
    "utm_source:google|utm_medium:organic|utm_campaign:gbp",
  );
});

test("page titles match the search intent of each page", () => {
  assert.match(read("app/page.tsx"), /"Web Design & Development Sydney \| AB Web Studio"/);
  assert.match(read("app/contact/page.tsx"), /"Start Your Website or Software Project \| AB Web Studio Sydney"/);
  const parramatta = landingPages.find(({ slug }) => slug === "web-design-parramatta");
  assert.equal(parramatta.seoTitle, "Web Design Parramatta & Western Sydney | AB Web Studio");
});

test("the Parramatta page names the Western Sydney areas served without claiming a local office", () => {
  const page = landingPages.find(({ slug }) => slug === "web-design-parramatta");
  // Visible copy only: the areaServed metadata must not be able to satisfy these checks.
  const copy = JSON.stringify([page.intro, page.sections, page.faqs]);
  const areas = [
    "Guildford", "Greystanes", "Parramatta", "Merrylands", "Granville", "Wentworthville", "South Wentworthville",
    "Pemulwuy", "Auburn", "Silverwater", "Blacktown", "Penrith", "Liverpool", "Bankstown", "Castle Hill", "Norwest",
  ];
  for (const area of areas) {
    assert.ok(copy.includes(area), `copy: ${area}`);
    assert.ok(page.areaServed.includes(area), `areaServed: ${area}`);
  }
  for (const trade of ["trade", "builder", "removalist", "retail", "restaurant", "professional"]) {
    assert.ok(copy.toLowerCase().includes(trade), trade);
  }
  assert.doesNotMatch(copy, /our (Parramatta|Western Sydney) office|based in (Parramatta|Western Sydney|Greystanes)/i);
  assert.match(copy, /Australia/);
});

test("structured data links pages to the one organisation and website entity", () => {
  assert.match(read("app/services/LandingPageView.tsx"), /"@type": "WebPage"[\s\S]{0,300}#website/);
  assert.match(read("app/contact/page.tsx"), /isPartOf: \{ "@id": `\$\{siteConfig\.url\}\/#website` \}/);
  assert.match(read("app/layout.tsx"), /\{ "@type": "AdministrativeArea", name: "Western Sydney" \}/);
  for (const file of sources("app")) assert.doesNotMatch(read(file), /AggregateRating|"@type": "Review"/, file);
});

test("every literal internal link points at an existing route", () => {
  const routes = new Set([
    "/", "/about", "/contact", "/work", "/services", "/studio", "/privacy", "/terms", "/guides", "/experience",
    ...servicePages.map(({ slug }) => `/services/${slug}`),
    ...allLandingPages.map((page) => landingPath(page)),
    ...projects.map(({ slug }) => `/work/${slug}`),
  ]);
  for (const file of sources("app")) {
    if (file.startsWith("app/preview/")) continue;
    for (const [, href] of read(file).matchAll(/href(?:=|:\s*)"(\/[^"]*)"/g)) {
      const path = href.split(/[?#]/)[0] || "/";
      if (/\.[a-z0-9]+$/i.test(path)) continue;
      assert.ok(routes.has(path), `${file}: ${href}`);
    }
  }
});

test("the e-commerce floor is $3,500 wherever it is stated (owner decision, 6 December 2026)", () => {
  assert.match(contactScopeNote, /E-commerce builds typically start from \$3,500/);
  assert.match(contactScopeNote, /custom business software and inventory platforms from \$4,000/);
  assert.match(JSON.stringify(servicePages.find(({ slug }) => slug === "ecommerce-website-development").faqs), /\$3,500/);
});

// A backtracking pattern here once took seconds for a 30-character path.
test("a long, almost valid landing page is rejected immediately", () => {
  const started = performance.now();
  assert.deepEqual(sanitizeAttribution({ landingPage: "/work/" + "a".repeat(28) + "." }), {});
  assert.ok(performance.now() - started < 200, "landing page check must not backtrack");
  assert.deepEqual(sanitizeAttribution({ landingPage: "/services/web-design-parramatta/" }), { landingPage: "/services/web-design-parramatta/" });
  assert.deepEqual(sanitizeAttribution({ landingPage: "//evil.example" }), {});
});

test("an opt-out signal switched on later also stops stored details being sent", () => {
  const storage = memoryStorage();
  captureAttribution({ search: "?utm_source=google", pathname: "/" }, storage, {});
  assert.deepEqual(readAttribution(storage, { globalPrivacyControl: true }), {});
  assert.deepEqual(readAttribution(storage, { doNotTrack: "1" }), {});
});

test("a stored campaign survives later pages even when its landing path was unusable", () => {
  const storage = memoryStorage();
  captureAttribution({ search: "?utm_source=google", pathname: "/x.html" }, storage, {});
  captureAttribution({ search: "", pathname: "/contact" }, storage, {});
  assert.deepEqual(readAttribution(storage), { source: "google" });
});
