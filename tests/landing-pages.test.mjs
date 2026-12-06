import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { contactServiceKeys } from "../app/contact-options.ts";
import { findProject } from "../app/project-data.ts";
import { allLandingPages, guidePages, landingContactHref, landingPages, landingPath } from "../app/services/landing-data.ts";
import { servicePages } from "../app/services/service-data.ts";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

// Primary keyword each page targets (brief, December 2026 keyword plan).
const primaryKeyword = {
  "web-design-for-tradies": "web design for tradies",
  "small-business-website-design": "small business website design",
  "web-design-parramatta": "web design in parramatta",
  "web-design-penrith": "web design in penrith",
  "website-cost-australia": "how much does a website cost in australia",
};

const pageText = (page) => [
  page.intro,
  ...page.sections.flatMap((section) => [section.heading, ...section.paragraphs, ...(section.points ?? [])]),
  ...page.faqs.flatMap((faq) => [faq.question, faq.answer]),
].join(" ");
const wordCount = (text) => text.split(/\s+/).filter(Boolean).length;

test("the four landing pages and the cost guide exist with unique slugs that do not shadow a service", () => {
  assert.deepEqual(landingPages.map((page) => page.slug), ["web-design-for-tradies", "small-business-website-design", "web-design-parramatta", "web-design-penrith"]);
  assert.deepEqual(guidePages.map((page) => page.slug), ["website-cost-australia"]);
  const serviceSlugs = new Set(servicePages.map((service) => service.slug));
  for (const page of allLandingPages) assert.ok(!serviceSlugs.has(page.slug), page.slug);
  assert.equal(landingPath(guidePages[0]), "/guides/website-cost-australia");
  assert.equal(landingPath(landingPages[0]), "/services/web-design-for-tradies");
});

test("titles stay within 60 characters with the brand last, and descriptions fit 120-160 characters", () => {
  const titles = new Set(servicePages.map((service) => service.seoTitle));
  for (const page of allLandingPages) {
    assert.ok(page.seoTitle.length <= 60, `${page.slug}: ${page.seoTitle.length}`);
    assert.ok(page.seoTitle.endsWith(" | AB Web Studio"), page.slug);
    assert.ok(page.seoDescription.length >= 120 && page.seoDescription.length <= 160, `${page.slug}: ${page.seoDescription.length}`);
    assert.ok(!titles.has(page.seoTitle), `${page.slug} duplicates a title`);
    titles.add(page.seoTitle);
  }
});

// Title phrase as the brief writes it, and the natural-language form used in one H2.
const titlePhrase = {
  "web-design-for-tradies": "web design for tradies",
  "small-business-website-design": "small business website design",
  "web-design-parramatta": "web design parramatta",
  "web-design-penrith": "web design penrith",
  "website-cost-australia": "how much does a website cost in australia",
};
const headingPhrase = {
  "web-design-for-tradies": "web design for tradies",
  "small-business-website-design": "small business website design",
  "web-design-parramatta": "web design in parramatta",
  "web-design-penrith": "web design in penrith",
  "website-cost-australia": "website costs in australia",
};

test("the primary keyword appears in the title, first sentence and one H2", () => {
  for (const page of allLandingPages) {
    assert.ok(page.seoTitle.toLowerCase().includes(titlePhrase[page.slug]), `${page.slug}: ${page.seoTitle}`);
    const firstSentence = page.intro.split(/(?<=[.?!:])\s/)[0].toLowerCase();
    assert.ok(firstSentence.includes(primaryKeyword[page.slug]), `${page.slug} intro: ${firstSentence}`);
    const headings = page.sections.map((section) => section.heading.toLowerCase());
    assert.ok(headings.some((heading) => heading.includes(headingPhrase[page.slug])), `${page.slug} H2s: ${headings}`);
  }
  // H1s are the brief's wording.
  assert.deepEqual(allLandingPages.map((page) => page.h1), [
    "Websites for Tradies, Builders and Trade Businesses",
    "Website Design for Small Businesses",
    "Web Design in Parramatta",
    "Web Design in Penrith",
    "How Much Does a Website Cost in Australia?",
  ]);
});

test("each page has enough genuine copy; location pages are intentionally shorter", () => {
  for (const page of allLandingPages) {
    const words = wordCount(pageText(page));
    const minimum = page.kind === "location" ? 400 : 600;
    assert.ok(words >= minimum && words <= 1100, `${page.slug}: ${words} words`);
  }
});

test("proof uses 2-3 real portfolio projects and the guide carries none", () => {
  // The supporting-project grid has two columns, so more than two supporting projects leaves an orphan card.
  for (const page of landingPages) {
    assert.ok(page.proof.length >= 2 && page.proof.length <= 3, page.slug);
    assert.equal(new Set(page.proof.map((entry) => entry.slug)).size, page.proof.length, page.slug);
    for (const entry of page.proof) assert.ok(findProject(entry.slug), `${page.slug}: unknown project ${entry.slug}`);
  }
  for (const page of guidePages) assert.equal(page.proof.length, 0);
});

test("location pages do not present Adelaide work as local proof", () => {
  for (const page of landingPages.filter((entry) => entry.kind === "location")) {
    for (const entry of page.proof) assert.doesNotMatch(entry.slug, /adelaide/, page.slug);
    assert.match(page.proofIntro, /not published a .+ case study yet/);
  }
});

test("FAQs hold 4-6 questions each and stay unique across services and landing pages", () => {
  const questions = [...servicePages, ...allLandingPages].flatMap((page) => page.faqs.map((faq) => faq.question));
  assert.equal(new Set(questions).size, questions.length);
  for (const page of allLandingPages) assert.ok(page.faqs.length >= 4 && page.faqs.length <= 6, page.slug);
});

test("every dollar figure in landing copy is already published on a service page", () => {
  const serviceCopy = servicePages.flatMap((service) => service.faqs.map((faq) => faq.answer)).join(" ");
  const published = new Set(serviceCopy.match(/\$[\d,]+\+?/g));
  for (const page of allLandingPages) {
    for (const amount of pageText(page).match(/\$[\d,]+\+?/g) ?? []) {
      assert.ok(published.has(amount) || published.has(`${amount}+`), `${page.slug}: ${amount} is not published elsewhere`);
    }
  }
});

test("CTAs open the existing enquiry form and related links point at real routes", () => {
  const routes = new Set([
    ...servicePages.map((service) => `/services/${service.slug}`),
    ...allLandingPages.map(landingPath),
  ]);
  for (const page of allLandingPages) {
    if (page.contactService) assert.ok(Object.hasOwn(contactServiceKeys, page.contactService), page.slug);
    assert.match(landingContactHref(page), /^\/contact(\?service=[\w-]+)?$/);
    assert.ok(page.related.length >= 3, page.slug);
    for (const link of page.related) {
      assert.ok(routes.has(link.href), `${page.slug}: ${link.href}`);
      assert.notEqual(link.href, landingPath(page), `${page.slug} links to itself`);
      assert.doesNotMatch(link.label, /click here|read more/i);
    }
  }
});

test("Web Design Sydney links every location page, and SEO, web design and maintenance cross-link", async () => {
  const detail = await read("../app/services/[slug]/page.tsx");
  assert.match(detail, /page\.contactService === service\.slug/);
  for (const page of landingPages) assert.equal(page.contactService, "web-design-sydney", page.slug);
  for (const [from, to] of [["web-design-sydney", "seo-local-visibility"], ["web-design-sydney", "website-maintenance"], ["seo-local-visibility", "web-design-sydney"], ["website-maintenance", "seo-local-visibility"]]) {
    assert.match(detail, new RegExp(`"${from}": \\[[^\\]]*"${to}"`), `${from} -> ${to}`);
  }
});

test("landing pages are wired into the route, sitemap, footer, services index and llms.txt", async () => {
  const [detail, guide, sitemap, footer, servicesIndex, llms, work] = await Promise.all([
    read("../app/services/[slug]/page.tsx"),
    read("../app/guides/website-cost-australia/page.tsx"),
    read("../app/sitemap.ts"),
    read("../app/site-footer.tsx"),
    read("../app/services/page.tsx"),
    read("../public/llms.txt"),
    read("../app/work/[slug]/page.tsx"),
  ]);
  assert.match(detail, /\[\.\.\.servicePages, \.\.\.landingPages\]/);
  assert.match(detail, /if \(landing\) return <LandingPageView page=\{landing\} \/>/);
  assert.match(guide, /landingMetadata\(guide\)/);
  assert.match(sitemap, /allLandingPages\.map/);
  assert.match(footer, /allLandingPages\.map/);
  assert.match(servicesIndex, /allLandingPages\.map/);
  assert.match(work, /relatedLanding/);
  for (const page of allLandingPages) assert.ok(llms.includes(`https://www.abwebstudio.com.au${landingPath(page)}`), page.slug);
});

test("landing schema publishes Service or Article, FAQPage and BreadcrumbList without a street address", async () => {
  const [view, layout] = await Promise.all([read("../app/services/LandingPageView.tsx"), read("../app/layout.tsx")]);
  assert.match(view, /"@type": "Service"/);
  assert.match(view, /"@type": "Article"/);
  assert.match(view, /faqSchema\(page\.faqs\)/);
  assert.match(view, /"@type": "BreadcrumbList"/);
  assert.match(view, /title: \{ absolute: title \}/);
  assert.match(view, /alternates: \{ canonical: path \}/);
  assert.doesNotMatch(layout, /streetAddress/);
  assert.match(layout, /areaServed: \[\s*\{ "@type": "City", name: "Sydney" \},\s*\{ "@type": "Country", name: "Australia" \},/);
});

test("landing copy uses Australian spelling and leaves owner TODOs for missing local facts", async () => {
  const source = await read("../app/services/landing-data.ts");
  assert.doesNotMatch(source, /\b(optimized|specialized|customized|organization|color)\b/i);
  assert.match(source, /TODO\(owner\): confirm whether you meet Parramatta clients in person/);
  assert.match(source, /TODO\(owner\): confirm whether you meet Penrith clients in person/);
});

test("the homepage carries the website design Sydney title and description", async () => {
  const home = await read("../app/page.tsx");
  assert.match(home, /"Web Design Sydney & Custom Business Software \| AB Web Studio"/);
  assert.match(home, /title: \{ absolute: homeTitle \}/);
  assert.match(home, /alternates: \{ canonical: "\/" \}/);
});
