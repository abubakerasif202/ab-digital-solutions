import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The Phase 2 Lighthouse baseline wrote test events to production on 2026-12-04 between
// 01:18 and 01:46 UTC. No stored field identifies them, so every report must drop that window.
const TEST_WINDOW_EXCLUSION =
  "AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))";

const sql = readFileSync(new URL("../docs/analytics-queries.sql", import.meta.url), "utf8");
// Strip comments before splitting: comment prose may contain semicolons.
const queries = sql
  .replace(/--.*$/gm, "")
  .split(";")
  .map((statement) => statement.trim())
  .filter((statement) => /\bFROM\s+default\.web_events\b/i.test(statement));

test("every reporting query reads only and excludes the known production test window", () => {
  assert.equal(queries.length, 12);
  queries.forEach((query, index) => {
    assert.match(query, /^SELECT\b/i, `query ${index + 1} is read-only`);
    assert.ok(query.includes(TEST_WINDOW_EXCLUSION), `query ${index + 1} excludes 2026-12-04 01:18-01:46 UTC`);
  });
});
