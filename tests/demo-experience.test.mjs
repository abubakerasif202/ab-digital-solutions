import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { demoCatalog, demoSlugs, findDemo, demoPath, demoEnquiryPath } = await import("../app/demo/catalog.ts");
const { sanitizeLabel } = await import("../app/lib/analytics-labels.ts");
const { storedLabel, analyticsPath, OTHER_PATH } = await import("../app/lib/analytics-vocabulary.ts");
const { createDemoStore } = await import("../app/demo/_shared/demo-store.ts");
const { default: robots } = await import("../app/robots.ts");
const { default: sitemap } = await import("../app/sitemap.ts");
const { contactServiceKeys } = await import("../app/contact-options.ts");
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the catalogue lists the three flagship demos with their own enquiry service and features", () => {
  assert.deepEqual([...demoSlugs], ["ember-olive", "aurel", "vanta"]);
  for (const demo of demoCatalog) {
    assert.ok(Object.hasOwn(contactServiceKeys, demo.serviceKey), `${demo.slug} service key is accepted by the enquiry form`);
    assert.ok(demo.features.length >= 6, `${demo.slug} offers selectable features`);
    assert.equal(new Set(demo.features.map(({ id }) => id)).size, demo.features.length, `${demo.slug} feature ids are unique`);
  }
  assert.equal(findDemo("nope"), undefined);
  assert.equal(demoPath("aurel", "admin"), "/demo/aurel?view=admin");
  assert.equal(demoEnquiryPath("vanta"), "/contact?demo=vanta&service=ecommerce");
});

test("demo interaction labels are accepted only for catalogued demos and never carry free text", () => {
  assert.equal(sanitizeLabel("cta_click", "demo:launch:ember-olive"), "demo:launch:ember-olive");
  assert.equal(sanitizeLabel("cta_click", "demo:feature:vanta:add-to-cart"), "demo:feature:vanta:add-to-cart");
  assert.equal(sanitizeLabel("cta_click", "demo:feature:vanta"), "", "a feature label needs its id");
  assert.equal(sanitizeLabel("cta_click", "demo:launch:ember olive"), "");
  assert.equal(sanitizeLabel("cta_click", "demo:launch:ember-olive:0400123456"), "");
  assert.equal(storedLabel("cta_click", "demo:complete:aurel:inspection-booked"), "demo:complete:aurel:inspection-booked");
  assert.equal(storedLabel("cta_click", "demo:launch:made-up-demo"), "", "unknown demo slugs are dropped");
  assert.equal(sanitizeLabel("page_view", "demo:launch:aurel"), "", "demo labels belong to cta_click only");
});

test("demo routes are recorded by path and the landing page is a known route", () => {
  assert.equal(analyticsPath("/experience"), "/experience");
  assert.equal(analyticsPath("/demo/aurel?view=admin"), "/demo/aurel");
  assert.equal(analyticsPath("/demo/unknown"), OTHER_PATH);
});

test("only /experience is indexable: demos remain crawlable so noindex and X-Robots-Tag work, and stay out of the sitemap", () => {
  const rules = [robots().rules].flat();
  for (const rule of rules) {
    assert.ok(![rule.disallow].flat().includes("/demo/"), "robots.txt must not disallow /demo/ so crawlers can read noindex");
  }
  const urls = sitemap().map((entry) => entry.url);
  assert.ok(urls.some((url) => url.endsWith("/experience")));
  assert.ok(!urls.some((url) => url.includes("/demo")));
  assert.match(read("app/demo/layout.tsx"), /index: false, follow: false/);
  assert.match(read("app/demo/[app]/page.tsx"), /dynamicParams = false/);
  assert.match(read("next.config.ts"), /source: "\/demo\/:path\*"[\s\S]{0,120}X-Robots-Tag[\s\S]{0,60}noindex, nofollow/);
});

test("the enquiry form reads a catalogued demo and sends the chosen features inside the message", () => {
  const form = read("app/components/ContactForm.tsx");
  assert.match(form, /params\.get\("demo"\)/);
  assert.match(form, /findDemo\(slug\)/);
  assert.match(form, /name="feature"/);
  assert.match(form, /Features wanted: /);
  assert.doesNotMatch(form, /key !== "service"\)\);\s*\n/, "feature values must not be collapsed into one field");
});

test("demo stores are seeded, update immutably, and reset to the seed", () => {
  let seeds = 0;
  const store = createDemoStore({ id: "test-store", version: 1, seed: () => ({ count: 0, seed: ++seeds }) });
  const first = store.get();
  assert.deepEqual(first, { count: 0, seed: 1 });
  store.set((state) => ({ ...state, count: state.count + 1 }));
  assert.equal(store.get().count, 1);
  assert.equal(first.count, 0, "previous state is not mutated");
  store.reset();
  assert.equal(store.get().count, 0);
  assert.equal(store.get().seed, 2, "reset builds a fresh seed");
});

test("the demo shell always offers return, reset and enquiry actions", () => {
  const shell = read("app/demo/_shared/DemoShell.tsx");
  assert.match(shell, /Back to AB Web Studio/);
  assert.match(shell, /Reset demo/);
  assert.match(shell, /Build This for My Business/);
  assert.match(shell, /demoEnquiryPath\(demo\.slug\)/);
});

test("demos make no network requests of their own", () => {
  const files = ["app/demo/_shared/DemoRuntime.tsx", "app/demo/_shared/demo-store.ts", "app/demo/_shared/DemoShell.tsx"];
  for (const file of files) assert.doesNotMatch(read(file), /\bfetch\(|XMLHttpRequest|sendBeacon/, file);
});
