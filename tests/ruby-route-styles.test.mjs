import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("Folio route styles are not part of the root CSS entry", async () => {
  const layout = await read("app/layout.tsx");
  assert.match(layout, /import "\.\/globals\.css"/);
  assert.doesNotMatch(layout, /styles\/folio-[^"]+\.css/);
  assert.doesNotMatch(layout, /import "\.\/styles\/(?:cinematic|cinematic-interiors|project-exhibition|ruby-cinematic|ruby-kinetic|homepage-refinement)\.css"/);
  const home = await read("app/page.tsx");
  assert.match(home, /import "\.\/styles\/folio-home\.css"/);
  for (const route of ["services", "work"]) assert.ok((await read(`app/${route}/layout.tsx`)).includes(`styles/folio-${route}.css`));
  assert.match(await read("app/components/studio/StudioAbout.tsx"), /styles\/folio-about\.css/);
  assert.doesNotMatch(await read("app/contact/layout.tsx"), /cinematic-interiors\.css/);
  assert.doesNotMatch(await read("app/studio/page.tsx"), /cinematic-interiors\.css/);
});

test("interactive homepage content and shared footer are not deferred offscreen", async () => {
  const [globals, sections] = await Promise.all([read("app/globals.css"), read("app/styles/folio-enquiry.css")]);
  assert.doesNotMatch(globals, /\.site-footer[^{}]*\{[^}]*content-visibility:\s*auto/);
  assert.doesNotMatch(sections, /content-visibility:\s*auto/);
});
