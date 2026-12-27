import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("brand variants are local accessible vectors and application icons are non-empty", async () => {
  for (const name of ["ab-monogram", "ab-logo-horizontal", "ab-logo-light", "ab-logo-dark", "ab-mark"]) {
    const svg = await read(`../public/brand/${name}.svg`);
    assert.match(svg, /viewBox=/);
    assert.match(svg, /<title/);
    assert.doesNotMatch(svg, /<image|<script/i);
  }
  for (const path of ["../public/apple-touch-icon.png", "../public/brand/ab-mark-192.png", "../public/brand/ab-mark-512.png"]) {
    assert.ok((await stat(new URL(path, import.meta.url))).size > 100);
  }
});

test("homepage features seven case studies in editorial order and Work retains the full registry", async () => {
  const [portfolio, work, { projects }] = await Promise.all([read("../app/components/PortfolioSection.tsx"), read("../app/components/WorkIndexBody.tsx"), import("../app/project-data.ts")]);
  // Diverse industry showcase led by construction/planning, internal software and bookings; all published stay on /work.
  assert.deepEqual([...portfolio.matchAll(/slug: "([^"]+)"/g)].map(([, slug]) => slug),
    ["milestone-renovate", "247-inventory-system", "on-call-trailers", "hf-removals-adelaide", "wild-pest-solutions", "fresh-stop", "mrk-removals-adelaide"]);
  assert.ok(projects.filter((project) => project.buyerOutcome).length >= 3, "lead projects state problem, build and result");
  for (const slug of ["milestone-renovate", "247-inventory-system", "on-call-trailers"]) {
    assert.ok(projects.find((project) => project.slug === slug)?.buyerOutcome, `${slug} has a buyerOutcome`);
  }
  assert.doesNotMatch(portfolio, /home-work-stack/, "technical stacks stay on case study pages");
  assert.match(portfolio, /Explore all \{projects\.length\} projects/);
  assert.match(portfolio, /<ProjectArtwork/);
  assert.match(work, /projects/);
  assert.match(work, /\/work\/\$\{project\.slug\}/);
});

test("studio motion supports static content, touch and reduced motion", async () => {
  const [styles, pointer, canvas, page] = await Promise.all([read("../app/studio.css"), read("../app/components/pointer-fx.ts"), read("../app/components/Hero3DCanvas.tsx"), read("../app/page.tsx")]);
  assert.match(styles, /prefers-reduced-motion: reduce/);
  assert.match(pointer, /finePointer\.matches && !reducedMotion\.matches/);
  assert.match(canvas, /new THREE\.TextureLoader\(\)[\s\S]{0,120}\.load\(\s*"\/brand\/ab-hero-monogram\.webp"/);
  assert.match(canvas, /new THREE\.PlaneGeometry\(/);
  assert.doesNotMatch(canvas, /TorusKnotGeometry|Math\.random/);
  assert.doesNotMatch(page, /IntroReveal/);
});

test("brand text files remain valid UTF-8 without mojibake", async () => {
  for (const path of ["../app/site-footer.tsx", "../app/opengraph-image.tsx", "../app/components/brand/ABLogo.tsx", "../app/agency-home.tsx", "../app/about/page.tsx", "../app/services/page.tsx", "../app/work/[slug]/page.tsx"]) {
    const bytes = await readFile(new URL(path, import.meta.url));
    const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    assert.doesNotMatch(source, /\u00c2[\u00a0-\u00bf]|\u00e2[\u0080-\u00bf\u2020\u20ac]/);
  }
});


test("mobile header keeps fixed navigation independent of backdrop containment", async () => {
  const styles = await read("../app/globals.css");
  const mobile = styles.slice(styles.indexOf("@media (max-width: 960px)"));
  assert.match(styles, /\.site-header \{[^}]*position: sticky;/);
  assert.doesNotMatch(styles, /\.site-header\s*\{[^}]*(?:backdrop-filter|transform|contain):/);
  assert.match(mobile, /\.site-nav \{[^}]*position: fixed;/);
  assert.match(mobile, /height: calc\(100dvh - var\(--header-height\)\)/);
});


test("static hero and WebGL preserve the supplied authentic artwork", async () => {
  const [fallback, canvas] = await Promise.all([read("../app/components/HeroFallback.tsx"), read("../app/components/Hero3DCanvas.tsx")]);
  for (const source of [fallback, canvas]) assert.ok(source.includes("/brand/ab-hero-monogram.webp"));
  assert.match(fallback, /width=\{936\}/);
  assert.match(fallback, /height=\{792\}/);
  assert.match(fallback, /aria-hidden="true"/);
  assert.doesNotMatch(fallback, /LOGO_PATHS|<canvas|useEffect/);
  assert.doesNotMatch(canvas, /ExtrudeGeometry|SVGLoader|studioRadiance/);
  assert.match(canvas, /texture\.dispose\(\)/);
  assert.match(canvas, /if \(disposed\) return/);
});

test("the retired intro video is not shipped", async () => {
  // The intro is poster-only (no <video>); its mp4 was unreferenced dead weight.
  await assert.rejects(stat(new URL("../public/video/ab-web-studio-intro.mp4", import.meta.url)), { code: "ENOENT" });
});
