import { test } from "node:test";
import assert from "node:assert/strict";
const { analyticsPath, storedLabel, OTHER_PATH } = await import("../app/lib/analytics-vocabulary.ts");
const { projects } = await import("../app/project-data.ts");
const { servicePages } = await import("../app/services/service-data.ts");

test("only recognised application routes are stored as paths", () => {
  for (const path of ["/", "/about", "/contact", "/privacy", "/services", "/studio", "/work", "/services/web-design-sydney", "/services/web-design-parramatta", "/guides/website-cost-australia", "/work/on-call-trailers"]) {
    assert.equal(analyticsPath(path), path);
  }
  for (const project of projects) assert.equal(analyticsPath(`/work/${project.slug}`), `/work/${project.slug}`);
  for (const service of servicePages) assert.equal(analyticsPath(`/services/${service.slug}`), `/services/${service.slug}`);
  assert.equal(analyticsPath("/work/on-call-trailers/"), "/work/on-call-trailers");
  for (const path of ["/work/jane-doe", "/contact/0412345678", "/jane.doe@example.com", "/services/john-smith", "/random"]) {
    assert.equal(analyticsPath(path), OTHER_PATH, path);
  }
});

test("portfolio labels are stored only for projects in the canonical registry", () => {
  assert.equal(storedLabel("cta_click", "portfolio:on-call-trailers"), "portfolio:on-call-trailers");
  assert.equal(storedLabel("cta_click", "portfolio:247-truck-tyre-services"), "portfolio:247-truck-tyre-services");
  assert.equal(storedLabel("cta_click", "portfolio:john-smith"), "");
  assert.equal(storedLabel("portfolio_view", "portfolio_section"), "portfolio_section");
  assert.equal(storedLabel("portfolio_view", "portfolio_index"), "portfolio_index");
  assert.equal(storedLabel("portfolio_view", "portfolio:mrk-removals-adelaide"), "portfolio:mrk-removals-adelaide");
  assert.equal(storedLabel("portfolio_view", "portfolio:john-smith"), "");
  assert.equal(storedLabel("pricing_view", "pricing_section"), "pricing_section");
  assert.equal(storedLabel("pricing_view", "pricing_guide"), "pricing_guide");
  assert.equal(storedLabel("pricing_view", "unlisted"), "");
  assert.equal(storedLabel("quote_form_error", "contact_form"), "contact_form");
  assert.equal(storedLabel("quote_form_error", "Jane Doe"), "");
});

test("outbound destinations are recorded as known categories, client sites by registry slug, else 'other'", () => {
  assert.equal(storedLabel("cta_click", "outbound:www.linkedin.com"), "outbound:linkedin");
  assert.equal(storedLabel("cta_click", "outbound:www.instagram.com"), "outbound:instagram");
  assert.equal(storedLabel("cta_click", "outbound:oncalltrailers.com.au"), "outbound:client:on-call-trailers");
  assert.equal(storedLabel("cta_click", "outbound:www.jufajaconstructions.com.au"), "outbound:client:jufaja-homes");
  assert.equal(storedLabel("cta_click", "outbound:4point-concrete-website.vercel.app"), "outbound:client:4-point-concrete");
  assert.equal(storedLabel("cta_click", "outbound:johnsmith.com"), "outbound:other");
  assert.equal(storedLabel("cta_click", "outbound:jane-doe.github.io"), "outbound:other");
});

test("referrers are recorded as known traffic sources, client sites or 'other'", () => {
  assert.equal(storedLabel("page_view", "ref:google.com.au|utm_source:google"), "ref:google|utm_source:google");
  assert.equal(storedLabel("page_view", "ref:google.com"), "ref:google");
  assert.equal(storedLabel("page_view", "ref:bing.com"), "ref:bing");
  assert.equal(storedLabel("page_view", "ref:facebook.com"), "ref:facebook");
  assert.equal(storedLabel("page_view", "ref:t.co"), "ref:x");
  assert.equal(storedLabel("page_view", "ref:chatgpt.com"), "ref:chatgpt");
  assert.equal(storedLabel("page_view", "ref:oncalltrailers.com.au"), "ref:client:on-call-trailers");
  assert.equal(storedLabel("page_view", "ref:jane.doe"), "ref:other");
  assert.equal(storedLabel("page_view", "ref:johnsmith.com.au"), "ref:other");
  assert.equal(storedLabel("page_view", "ref:private"), "ref:private");
  assert.equal(storedLabel("page_view", "ref:redacted"), "ref:redacted");
});

test("existing closed labels pass through unchanged", () => {
  for (const label of ["phone", "email", "whatsapp", "project_cta", "studio_entry"]) assert.equal(storedLabel("cta_click", label), label);
  assert.equal(storedLabel("form_start", "contact_form"), "contact_form");
  assert.equal(storedLabel("page_view", "utm_source:newsletter|utm_medium:email|utm_campaign:unlisted"), "utm_source:newsletter|utm_medium:email|utm_campaign:unlisted");
  assert.equal(storedLabel("page_view", "Jane Doe"), "");
  assert.equal(storedLabel("web_vital", "x"), "");
});
