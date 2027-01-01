import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("service headings stay outside the disclosure control so heading navigation keeps them", async () => {
  const accordion = await source("app/components/home/ServiceAccordion.tsx");
  const summary = accordion.match(/<summary>[\s\S]*?<\/summary>/)?.[0];
  assert.ok(summary, "accordion keeps native summary controls");
  assert.doesNotMatch(summary, /<h[1-6]/);
  assert.match(summary, /\{group\.title\}/, "the control keeps its visible name");
  assert.match(accordion, /<h3 className="sr-only">\{group\.title\}<\/h3>\s*<details/);
});

test("the live Fresh Stop capture is described in one module only", async () => {
  const portfolio = await source("app/components/PortfolioSection.tsx");
  assert.doesNotMatch(portfolio, /fresh-stop-live-(mobile|desktop)-/);
  assert.match(portfolio, /freshStopLiveMobile/);
});
