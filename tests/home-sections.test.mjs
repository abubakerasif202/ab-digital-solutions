import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { homeSections, sectionEyebrow, sectionNumber } from "../app/home-sections.ts";

test("homepage chapter numbers are sequential with no duplicates", () => {
  const numbers = homeSections.map((section) => sectionNumber(section.id));
  assert.deepEqual(numbers, numbers.map((_, index) => String(index + 1).padStart(2, "0")));
  assert.equal(new Set(numbers).size, numbers.length);
  assert.deepEqual(homeSections.map(({ id }) => sectionEyebrow(id)), [
    "01 / Featured work",
    "02 / Services",
    "03 / Pricing",
    "04 / Meet the developer",
    "05 / How it works",
    "06 / Client reviews",
    "07 / Demos & Virtual Studio",
    "08 / FAQ",
    "09 / Free quote",
  ]);
  assert.ok(!homeSections.some((section) => section.id === "film"), "the stock Sydney film chapter is retired");
});

test("the process section owns the #process anchor and reuses the service steps", async () => {
  const section = await readFile(new URL("../app/components/ProcessSection.tsx", import.meta.url), "utf8");
  const home = await readFile(new URL("../app/agency-home.tsx", import.meta.url), "utf8");
  assert.match(section, /id="process"/);
  assert.match(section, /How the process/);
  assert.match(section, /serviceDelivery\["web-design-sydney"\]\.steps/);
  assert.match(section, /className="folio-deliverable"/);
  assert.doesNotMatch(section, /ruby-process-sketch/);
  assert.match(home, /<ProcessSection \/>/);
  assert.doesNotMatch(home, /\b0[1-9] \/ [A-Z]/);
});
