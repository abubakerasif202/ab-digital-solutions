import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { currentSydneyYear } from "../app/current-year.ts";

const read = (file) => readFile(new URL(file, import.meta.url), "utf8");

test("the footer year follows Sydney, not UTC", () => {
  assert.equal(currentSydneyYear(new Date("2026-12-31T21:00:00Z")), 2027);
  assert.equal(currentSydneyYear(new Date("2026-12-31T12:00:00Z")), 2026);
});

test("the enquiry form shows its own errors, with one version on every page", async () => {
  const form = await read("../app/components/ContactForm.tsx");
  assert.match(form, /noValidate/);
  assert.match(form, /form\.checkValidity\(\)/);
  assert.doesNotMatch(form, /reportValidity|simplified/);
});

test("pricing makes no unsupported popularity claim", async () => {
  assert.doesNotMatch(await read("../app/components/HomePricingSection.tsx"), /Most popular/);
});

test("homepage client reviews carry their chapter number", async () => {
  assert.match(await read("../app/agency-home.tsx"), /<SocialProof showHomeEyebrow \/>/);
});
