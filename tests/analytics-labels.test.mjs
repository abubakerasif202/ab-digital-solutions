import { test } from "node:test";
import assert from "node:assert/strict";
const { attributionLabel, linkLabel } = await import("../app/lib/analytics-labels.ts");

const origin = "https://www.abwebstudio.com.au";

test("landing attribution records the external referrer host and campaign parameters", () => {
  assert.equal(
    attributionLabel("https://www.google.com/search?q=web+design", "?utm_source=google&utm_medium=cpc&utm_campaign=spring-2027", origin),
    "ref:google.com|utm_source:google|utm_medium:cpc|utm_campaign:spring-2027",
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
  assert.equal(label, "ref:example.com|utm_source:newsletter|utm_campaign:redacted");
  assert.doesNotMatch(label, /private|@|inbox|</);
});

test("campaign values that could identify a person or carry a token are replaced, not filtered", () => {
  const cases = [
    ["?utm_source=jane.doe@example.com", "utm_source:redacted"],
    ["?utm_campaign=call-0423332037", "utm_campaign:redacted"],
    ["?utm_campaign=%2B61%20423%20332%20037", "utm_campaign:redacted"],
    ["?utm_campaign=Jane%20Doe", "utm_campaign:redacted"],
    ["?utm_source=eyJhbGciOiJIUzI1NiJ9abcdef123456", "utm_source:redacted"],
    ["?utm_campaign=a8f5f167f44f4964e6c998dee827110c", "utm_campaign:redacted"],
  ];
  for (const [search, expected] of cases) assert.equal(attributionLabel("", search, origin), expected, search);
});

test("ordinary campaign names and standard mediums are kept", () => {
  assert.equal(
    attributionLabel("", "?utm_source=facebook&utm_medium=Paid_Social&utm_campaign=spring-sale_2027", origin),
    "utm_source:facebook|utm_medium:paid_social|utm_campaign:spring-sale_2027",
  );
  assert.equal(attributionLabel("", "?utm_medium=my-secret-medium", origin), "utm_medium:other");
});

test("referrers are reduced to their registrable domain and private hosts are not recorded", () => {
  assert.equal(attributionLabel("https://jane-doe.wordpress.com/post", "", origin), "ref:wordpress.com");
  assert.equal(attributionLabel("https://mail.client.com.au/x", "", origin), "ref:client.com.au");
  assert.equal(attributionLabel("https://www.google.com.au/", "", origin), "ref:google.com.au");
  assert.equal(attributionLabel("http://192.168.1.20/admin", "", origin), "ref:private");
  assert.equal(attributionLabel("http://intranet/", "", origin), "ref:private");
  assert.equal(attributionLabel("https://dev.local/", "", origin), "ref:private");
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
