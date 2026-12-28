import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
const { POST } = await import("../app/api/analytics/route.ts");
// Upstash is managed here too: a build environment that exposes real store
// credentials must not route the limiter through the mocked fetch.
const keys = ["CLICKHOUSE_URL", "CLICKHOUSE_USER", "CLICKHOUSE_PASSWORD", "CLICKHOUSE_DATABASE", "CLICKHOUSE_TABLE", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"];
const saved = new Map(keys.map((key) => [key, process.env[key]]));
const originalFetch = globalThis.fetch;
let writes;
beforeEach(() => {
  writes = [];
  process.env.CLICKHOUSE_URL = "https://analytics.example.test";
  process.env.CLICKHOUSE_USER = "test";
  process.env.CLICKHOUSE_PASSWORD = "mock-password";
  process.env.CLICKHOUSE_DATABASE = "default";
  process.env.CLICKHOUSE_TABLE = "web_events";
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  globalThis.fetch = async (url, init) => { writes.push(JSON.parse(init.body)); return new Response(null, { status: 200 }); };
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const key of keys) { if (saved.get(key) === undefined) delete process.env[key]; else process.env[key] = saved.get(key); }
});
function request(payload, headers = {}) {
  return new Request("https://www.abwebstudio.com.au/api/analytics", { method: "POST", headers: { "Content-Type": "application/json", host: "www.abwebstudio.com.au", ...headers }, body: JSON.stringify(payload) });
}
test("successful enquiry event uses existing first-party pipeline without enquiry data", async () => {
  const response = await POST(request({ event_name: "project_enquiry", path: "/contact", label: "contact_form", email: "private@example.com", message: "private" }));
  assert.equal(response.status, 204);
  assert.equal(writes[0].event_name, "project_enquiry");
  assert.equal(writes[0].email, undefined);
  assert.equal(writes[0].message, undefined);
});
test("form start event is accepted without form field data", async () => {
  const response = await POST(request({ event_name: "form_start", path: "/contact", label: "contact_form", name: "Private Person" }));
  assert.equal(response.status, 204);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].event_name, "form_start");
  assert.equal(writes[0].label, "contact_form");
  assert.equal(writes[0].name, undefined);
});
test("quote error, portfolio view and pricing view events enforce closed vocabularies and drop PII", async () => {
  assert.equal((await POST(request({ event_name: "quote_form_error", path: "/contact", label: "contact_form", email: "private@example.com", phone: "0412345678" }))).status, 204);
  assert.equal((await POST(request({ event_name: "portfolio_view", path: "/work/mrk-removals-adelaide", label: "portfolio:mrk-removals-adelaide" }))).status, 204);
  assert.equal((await POST(request({ event_name: "portfolio_view", path: "/work", label: "portfolio:not-a-project" }))).status, 204);
  assert.equal((await POST(request({ event_name: "pricing_view", path: "/", label: "pricing_section" }))).status, 204);
  assert.deepEqual(
    writes.map((w) => [w.event_name, w.path, w.label]),
    [
      ["quote_form_error", "/contact", "contact_form"],
      ["portfolio_view", "/work/mrk-removals-adelaide", "portfolio:mrk-removals-adelaide"],
      ["portfolio_view", "/work", ""],
      ["pricing_view", "/", "pricing_section"],
    ],
  );
  assert.equal(writes[0].email, undefined);
  assert.equal(writes[0].phone, undefined);
});
test("labels posted directly to the endpoint are screened on the server", async () => {
  await POST(request({ event_name: "page_view", path: "/", label: "Jane Doe 0412 345 678" }));
  await POST(request({ event_name: "page_view", path: "/", label: "utm_source:google|utm_campaign:john_smith" }));
  await POST(request({ event_name: "cta_click", path: "/", label: "jane@example.com" }));
  await POST(request({ event_name: "cta_click", path: "/", label: "phone" }));
  assert.deepEqual(writes.map((write) => write.label), ["", "utm_source:google|utm_campaign:unlisted", "", "phone"]);
});
test("stored paths, portfolio slugs, destinations and referrers come from closed vocabularies", async () => {
  await POST(request({ event_name: "page_view", path: "/work/jane-doe-0412345678", label: "ref:jane.doe" }));
  await POST(request({ event_name: "cta_click", path: "/work", label: "portfolio:john-smith" }));
  await POST(request({ event_name: "cta_click", path: "/work/on-call-trailers", label: "outbound:oncalltrailers.com.au" }));
  await POST(request({ event_name: "cta_click", path: "/about", label: "outbound:johnsmith.com" }));
  assert.deepEqual(writes.map((write) => [write.path, write.label]), [
    ["/(other)", "ref:other"],
    ["/work", ""],
    ["/work/on-call-trailers", "outbound:client:on-call-trailers"],
    ["/about", "outbound:other"],
  ]);
});
test("unknown events and cross-origin writes are rejected", async () => {
  assert.equal((await POST(request({ event_name: "failed_enquiry", path: "/contact" }))).status, 400);
  assert.equal((await POST(request({ event_name: "project_enquiry", path: "/contact" }, { origin: "https://evil.example" }))).status, 403);
  assert.equal(writes.length, 0);
});
test("an insecure ClickHouse URL never receives the credentials", async () => {
  const errorLog = console.error;
  console.error = () => {};
  try {
    process.env.CLICKHOUSE_URL = "http://analytics.example.test";
    assert.equal((await POST(request({ event_name: "page_view", path: "/" }))).status, 204);
    assert.equal(writes.length, 0);
    process.env.CLICKHOUSE_URL = "http://localhost:8123";
    assert.equal((await POST(request({ event_name: "page_view", path: "/" }))).status, 204);
    assert.equal(writes.length, 1);
  } finally {
    console.error = errorLog;
  }
});
test("ClickHouse writes never follow a redirect with the credentials", async () => {
  const inits = [];
  globalThis.fetch = async (url, init) => { inits.push(init); return new Response(null, { status: 200 }); };
  assert.equal((await POST(request({ event_name: "page_view", path: "/" }))).status, 204);
  assert.equal(inits.length, 1);
  assert.equal(inits[0].redirect, "error");
});
test("optional analytics stays inert without configuration", async () => {
  delete process.env.CLICKHOUSE_PASSWORD;
  assert.equal((await POST(request({ event_name: "page_view", path: "/" }))).status, 204);
  assert.equal(writes.length, 0);
});

test("chunked oversized payload is rejected even without content-length", async () => {
  const response = await POST(request({ event_name: "page_view", path: "/", extra: "x".repeat(5000) }));
  assert.equal(response.status, 413);
  assert.equal(writes.length, 0);
});

test("analytics writes are rate limited per client address", async () => {
  const headers = { "x-forwarded-for": "203.0.113.77" };
  let limited = 0;
  for (let i = 0; i < 305; i += 1) {
    const response = await POST(request({ event_name: "page_view", path: "/" }, headers));
    if (response.status === 429) limited += 1;
  }
  assert.equal(limited, 5);
  assert.equal(writes.length, 300);
});

test("analytics rate limit survives a Redis outage without per-request store calls", async () => {
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "mock-token";
  const errorLog = console.error;
  console.error = () => {};
  let storeCalls = 0;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("redis.example.test")) { storeCalls += 1; throw new Error("store down"); }
    writes.push(JSON.parse(init.body));
    return new Response(null, { status: 200 });
  };
  try {
    const headers = { "x-forwarded-for": "203.0.113.88" };
    for (let i = 0; i < 5; i += 1) assert.equal((await POST(request({ event_name: "page_view", path: "/" }, headers))).status, 204);
    assert.equal(storeCalls, 1);
    assert.equal(writes.length, 5);
  } finally {
    console.error = errorLog;
  }
});
