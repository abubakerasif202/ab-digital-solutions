import { test } from "node:test";
import assert from "node:assert/strict";
const { attributionLabel, linkLabel, sanitizeLabel } = await import("../app/lib/analytics-labels.ts");

const origin = "https://www.abwebstudio.com.au";
const approved = ["spring-2027", "launch"];

test("landing attribution records the referrer domain, known source and medium, and approved campaigns", () => {
  assert.equal(
    attributionLabel("https://www.google.com/search?q=web+design", "?utm_source=google&utm_medium=cpc&utm_campaign=spring-2027", origin, approved),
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
    // Separators split digit runs, so digits are counted across the whole value.
    ["?utm_campaign=0412-345-678", "utm_campaign:redacted"],
    ["?utm_source=61-423-332-037", "utm_source:redacted"],
    ["?utm_campaign=0412.345.678", "utm_campaign:redacted"],
    ["?utm_medium=04-1234-5678", "utm_medium:redacted"],
  ];
  for (const [search, expected] of cases) assert.equal(attributionLabel("", search, origin, approved), expected, search);
});

test("free-text values are never stored: unknown sources are 'other' and unapproved campaigns 'unlisted'", () => {
  const cases = [
    ["?utm_source=john_smith", "utm_source:other"],
    ["?utm_source=jsmith", "utm_source:other"],
    ["?utm_campaign=john_smith", "utm_campaign:unlisted"],
    ["?utm_campaign=jane.doe", "utm_campaign:unlisted"],
    ["?utm_campaign=AbCdEfGh-IjKlMnOp-QrStUv", "utm_campaign:unlisted"],
    ["?utm_medium=my-secret-medium", "utm_medium:other"],
  ];
  for (const [search, expected] of cases) assert.equal(attributionLabel("", search, origin, approved), expected, search);
});

test("ordinary sources, mediums and approved campaigns are kept, case-insensitively", () => {
  assert.equal(
    attributionLabel("", "?utm_source=Facebook&utm_medium=Paid_Social&utm_campaign=LAUNCH", origin, approved),
    "utm_source:facebook|utm_medium:paid_social|utm_campaign:launch",
  );
});

test("the default campaign list is empty, so no campaign name is stored until the owner approves it", () => {
  assert.equal(attributionLabel("", "?utm_campaign=spring-2027", origin), "utm_campaign:unlisted");
});

test("referrers are reduced to their registrable domain and private or personal hosts are not recorded", () => {
  assert.equal(attributionLabel("https://jane-doe.wordpress.com/post", "", origin), "ref:wordpress.com");
  assert.equal(attributionLabel("https://mail.client.com.au/x", "", origin), "ref:client.com.au");
  assert.equal(attributionLabel("https://www.google.com.au/", "", origin), "ref:google.com.au");
  assert.equal(attributionLabel("http://192.168.1.20/admin", "", origin), "ref:private");
  assert.equal(attributionLabel("http://[2001:db8::1]/", "", origin), "ref:private");
  assert.equal(attributionLabel("http://intranet/", "", origin), "ref:private");
  assert.equal(attributionLabel("https://dev.local/", "", origin), "ref:private");
  assert.equal(attributionLabel("https://john-smith-0412345678.com/", "", origin), "ref:redacted");
});

test("attribution is bounded to the analytics label length", () => {
  const long = "x".repeat(400);
  const label = attributionLabel(`https://${"a".repeat(60)}.example`, `?utm_source=${long}&utm_medium=${long}&utm_campaign=${long}&utm_term=${long}&utm_content=${long}`, origin);
  assert.ok(label.length <= 160, `label length ${label.length}`);
});

test("existing link classifications are preserved", () => {
  assert.equal(linkLabel("tel:+61423332037", origin, origin), "phone");
  assert.equal(linkLabel("mailto:enquiry@abwebstudio.com.au", origin, origin), "email");
  assert.equal(linkLabel("https://wa.me/61423332037", origin, origin), "whatsapp");
  assert.equal(linkLabel("https://www.linkedin.com/in/x", "https://www.linkedin.com/in/x", origin), "outbound:www.linkedin.com");
  assert.equal(linkLabel("/contact?service=web-design-sydney", `${origin}/contact?service=web-design-sydney`, origin), "project_cta");
  assert.equal(linkLabel("#project-enquiry", `${origin}/#project-enquiry`, origin), "project_cta");
  assert.equal(linkLabel("#contact", `${origin}/#contact`, origin), "project_cta");
  assert.equal(linkLabel("/work/on-call-trailers", `${origin}/work/on-call-trailers`, origin), "portfolio:on-call-trailers");
  assert.equal(linkLabel("/about", `${origin}/about`, origin), "");
});

test("Virtual Studio entrance links are labelled", () => {
  assert.equal(linkLabel("/studio", `${origin}/studio`, origin), "studio_entry");
  assert.equal(linkLabel("/studio#studio-content", `${origin}/studio#studio-content`, origin), "studio_entry");
});

test("the server keeps only labels that match each event's vocabulary", () => {
  // Labels the site itself produces pass unchanged.
  assert.equal(sanitizeLabel("page_view", "ref:google.com|utm_source:google|utm_medium:cpc|utm_campaign:unlisted"), "ref:google.com|utm_source:google|utm_medium:cpc|utm_campaign:unlisted");
  assert.equal(sanitizeLabel("page_view", "ref:private"), "ref:private");
  for (const label of ["phone", "email", "whatsapp", "project_cta", "studio_entry", "portfolio:247-truck-tyre-services", "outbound:www.linkedin.com"]) {
    assert.equal(sanitizeLabel("cta_click", label), label);
  }
  assert.equal(sanitizeLabel("form_start", "contact_form"), "contact_form");
  assert.equal(sanitizeLabel("project_enquiry", "contact_form"), "contact_form");
  assert.equal(sanitizeLabel("quote_form_error", "contact_form"), "contact_form");
  assert.equal(sanitizeLabel("portfolio_view", "portfolio_section"), "portfolio_section");
  assert.equal(sanitizeLabel("portfolio_view", "portfolio_index"), "portfolio_index");
  assert.equal(sanitizeLabel("portfolio_view", "portfolio:mrk-removals-adelaide"), "portfolio:mrk-removals-adelaide");
  assert.equal(sanitizeLabel("pricing_view", "pricing_section"), "pricing_section");
  assert.equal(sanitizeLabel("pricing_view", "pricing_guide"), "pricing_guide");

  // A client posting free text directly cannot store it.
  assert.equal(sanitizeLabel("page_view", "Jane Doe 0412 345 678"), "");
  assert.equal(sanitizeLabel("page_view", "utm_campaign:john_smith"), "utm_campaign:unlisted");
  assert.equal(sanitizeLabel("page_view", "utm_source:0412-345-678"), "utm_source:redacted");
  assert.equal(sanitizeLabel("page_view", "ref:john-smith-0412345678.com"), "ref:redacted");
  assert.equal(sanitizeLabel("cta_click", "jane@example.com"), "");
  assert.equal(sanitizeLabel("cta_click", "portfolio:Jane Doe"), "");
  assert.equal(sanitizeLabel("form_start", "Jane Doe"), "");
  assert.equal(sanitizeLabel("quote_form_error", "jane@example.com"), "");
  assert.equal(sanitizeLabel("portfolio_view", "portfolio:Jane Doe"), "");
  assert.equal(sanitizeLabel("portfolio_view", "portfolio:0412345678"), "");
  assert.equal(sanitizeLabel("pricing_view", "free_text"), "");
  assert.equal(sanitizeLabel("web_vital", "anything"), "");
});
