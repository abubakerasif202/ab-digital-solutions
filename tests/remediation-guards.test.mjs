import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";
import { findProject, projects } from "../app/project-data.ts";
import { BUDGET_OPTIONS, LEGACY_BUDGET_OPTIONS } from "../app/contact-options.ts";
import { serviceDisciplineFor, serviceDisciplines, serviceIndexNumber, servicePages } from "../app/services/service-data.ts";
import { socialProfiles } from "../app/site-config.ts";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

function luminance(hex) {
  return hex.slice(1).match(/../g).map((part) => {
    const channel = parseInt(part, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

test("next.config.ts redirects the apex host to www with HTTP 301", async () => {
  const source = await read("next.config.ts");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const { default: config } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}#host-redirect`);
  const rules = await config.redirects();
  const apexRule = rules.find((rule) => rule.has?.some((item) => item.type === "host" && item.value === "abwebstudio.com.au"));
  assert.ok(apexRule, "missing apex host redirect rule");
  assert.equal(apexRule.source, "/:path*");
  assert.equal(apexRule.destination, "https://www.abwebstudio.com.au/:path*");
  assert.equal(apexRule.statusCode, 301);
  assert.equal(apexRule.permanent, undefined);
});

test("social proof data carries the verified rating and exact Google review wording", async () => {
  const [{ socialProofData }, source, component] = await Promise.all([
    import("../app/testimonials-data.ts"),
    read("app/testimonials-data.ts"),
    read("app/components/SocialProof.tsx"),
  ]);
  assert.deepEqual(socialProofData.googleRating, {
    ratingValue: 5.0,
    reviewCount: 4,
    profileUrl: "https://share.google/B6mp6Yy8hrsZSP6kk",
    verifiedDate: "2026-12-22",
  });
  assert.deepEqual(socialProofData.testimonials.map(({ authorName, quote, source }) =>
    [authorName, quote, source]), [
    ["Ahmed Naseer", "Excellent service from AB Web Studio. They were professional, responsive and easy to work with from start to finish. The website looks modern, loads smoothly and was designed exactly around what we needed. Communication was clear throughout, and they were always willing to make changes and improve the details.\nHighly recommended for anyone looking for a professional website, redesign or online business presence. Great quality work and reliable service.", "Google"],
    ["Julian", "Very polite and friendly staff amazing services", "Google"],
    ["UMER AFTAB", "The best in the market .Highly recomended✨", "Google"],
  ]);
  assert.match(component, /if \(!hasSocialProof\(data\)\) return null/);
  assert.match(component, /export const ClientTestimonials = SocialProof/);
  assert.doesNotMatch(source + component, /lorem ipsum/i);
});

test("homepage featured portfolio showcases distinct sectors plus both selected removals projects", async () => {
  const portfolio = await read("app/components/PortfolioSection.tsx");
  const featuredBlock = portfolio.match(/const featured[^=]*=\s*\[([\s\S]*?)\];/)?.[1];
  assert.ok(featuredBlock, "featured lineup not found");
  const slugs = [...featuredBlock.matchAll(/slug:\s*"([^"]+)"/g)].map(([, slug]) => slug);
  assert.equal(slugs.length, 7);
  assert.equal(new Set(slugs).size, 7);
  const featuredProjects = slugs.map((slug) => {
    const project = findProject(slug);
    assert.ok(project, `unknown featured project: ${slug}`);
    return project;
  });
  const sectors = featuredProjects.filter(project => project.slug !== "hf-removals-adelaide").map((project) => project.sector);
  assert.equal(new Set(sectors).size, sectors.length, `duplicate sectors on homepage: ${sectors.join(", ")}`);
  const removals = featuredProjects.filter((project) => project.sector === "Removals");
  assert.deepEqual(removals.map(project => project.slug), ["hf-removals-adelaide", "mrk-removals-adelaide"]);
  assert.ok(!slugs.includes("zq-removals"), "ZQ Removals preview image should stay off the homepage until replaced");
});

test("service index helpers keep homepage disciplines and /services numbering aligned", () => {
  const seenNumbers = new Set();
  for (let i = 0; i < servicePages.length; i += 1) {
    const service = servicePages[i];
    const indexNum = serviceIndexNumber(service.slug);
    assert.equal(indexNum, String(i + 1).padStart(2, "0"));
    assert.ok(!seenNumbers.has(indexNum));
    seenNumbers.add(indexNum);
    const discipline = serviceDisciplineFor(service.slug);
    assert.ok(discipline, `${service.slug} must belong to a homepage discipline`);
    assert.ok(serviceDisciplines.includes(discipline));
  }
  assert.equal(projects.length, 19);
  assert.ok(BUDGET_OPTIONS.includes("$15,000+"));
  assert.ok(LEGACY_BUDGET_OPTIONS.includes("$8,000+"));
});

test("error messages and small accent labels meet WCAG 2.1 AA contrast on dark grounds", async () => {
  const [globals, homeChapters, enquiryCss] = await Promise.all([
    read("app/globals.css"),
    read("app/styles/home-chapters.css"),
    read("app/styles/folio-enquiry.css"),
  ]);
  const errorColour = enquiryCss.match(/\.field-error\s*\{[^}]*color:\s*(#[0-9a-fA-F]{6})/)?.[1];
  assert.ok(errorColour, "missing .field-error colour");
  for (const bg of ["#061416", "#0C2226", "#122C31", "#0A1D21", "#10272B"]) {
    assert.ok(contrast(errorColour, bg) >= 4.5, `${errorColour} on ${bg}`);
    assert.ok(contrast("#E6CB93", bg) >= 4.5, `#E6CB93 on ${bg}`);
  }
  assert.match(homeChapters, /\.harbour-home \.folio-home \.eyebrow\s*\{[^}]*color:\s*var\(--gold-bright\)/);
  assert.match(globals, /\.site-header\s*\{[^}]*z-index:\s*50;/);
  assert.match(globals, /\.site-header::before\s*\{[^}]*background:\s*rgba\(6,\s*20,\s*22,\s*0\.96\)/);
  assert.match(globals, /\.site-header\[data-scrolled\]\s*\{[^}]*border-bottom-color:/);
});

test("social profiles share one source of truth between layout schema and footer", async () => {
  const [layout, footer] = await Promise.all([
    read("app/layout.tsx"),
    read("app/site-footer.tsx"),
  ]);
  assert.equal(socialProfiles.length, 4);
  assert.deepEqual(
    socialProfiles.map(([label]) => label),
    ["LinkedIn", "GitHub", "Facebook", "Instagram"],
  );
  assert.match(layout, /import\s*\{[^}]*socialProfiles[^}]*\}\s*from\s*"\.\/site-config"/);
  assert.match(footer, /import\s*\{[^}]*socialProfiles[^}]*\}\s*from\s*"\.\/site-config"/);
  assert.match(layout, /sameAs:\s*socialProfiles\.map/);
  assert.match(layout, /"@type":\s*\["Organization",\s*"LocalBusiness",\s*"ProfessionalService"\]/);
});
