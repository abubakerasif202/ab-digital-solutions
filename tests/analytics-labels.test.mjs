import { test } from "node:test";
import assert from "node:assert/strict";
const { attributionLabel, linkLabel } = await import("../app/lib/analytics-labels.ts");

const origin = "https://www.abwebstudio.com.au";

test("landing attribution records the external referrer host and campaign parameters", () => {
  assert.equal(
    attributionLabel("https://www.google.com/search?q=web+design", "?utm_source=google&utm_medium=cpc&utm_campaign=spring-2027", origin),
    "ref:www.google.com|utm_source:google|utm_medium:cpc|utm_campaign:spring-2027",
  );
});

test("attribution ignores same-site referrers, empty values and unrelated query parameters", () => {
  assert.equal(attributionLabel(`${origin}/services`, "?service=web-design-sydney", origin), "");
  assert.equal(attributionLabel("", "", origin), "");
  assert.equal(attributionLabel("", "?utm_source=", origin), "");
});

test("attribution never stores referrer paths, query strings or personal data", () => {
  const label = attributionLabel(
    "https://mail.example.com/inbox?user=private@example.com",
    "?utm_source=newsletter&email=private@example.com&utm_campaign=hello%20<script>",
    origin,
  );
  assert.equal(label, "ref:mail.example.com|utm_source:newsletter|utm_campaign:helloscript");
  assert.doesNotMatch(label, /private|@|inbox|</);
});

test("attribution is bounded to the analytics label length", () => {
  const long = "x".repeat(400);
  const label = attributionLabel("https://a.example", `?utm_source=${long}&utm_medium=${long}&utm_campaign=${long}&utm_term=${long}&utm_content=${long}`, origin);
  assert.ok(label.length <= 160, `label length ${label.length}`);
});

test("existing link classifications are preserved", () => {
  assert.equal(linkLabel("tel:+61423332037", origin, origin), "phone");
  assert.equal(linkLabel("mailto:enquiry@abwebstudio.com.au", origin, origin), "email");
  assert.equal(linkLabel("https://wa.me/61423332037", origin, origin), "whatsapp");
  assert.equal(linkLabel("https://www.linkedin.com/in/x", "https://www.linkedin.com/in/x", origin), "outbound:www.linkedin.com");
  assert.equal(linkLabel("/contact?service=web-design-sydney", `${origin}/contact?service=web-design-sydney`, origin), "project_cta");
  assert.equal(linkLabel("#contact", `${origin}/#contact`, origin), "project_cta");
  assert.equal(linkLabel("/work/on-call-trailers", `${origin}/work/on-call-trailers`, origin), "portfolio:on-call-trailers");
  assert.equal(linkLabel("/about", `${origin}/about`, origin), "");
});

test("Virtual Studio entrance links are labelled", () => {
  assert.equal(linkLabel("/studio", `${origin}/studio`, origin), "studio_entry");
  assert.equal(linkLabel("/studio#studio-content", `${origin}/studio#studio-content`, origin), "studio_entry");
});
