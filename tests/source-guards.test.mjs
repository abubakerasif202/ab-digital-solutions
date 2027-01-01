// Source-regression guards: fast assertions over source text that protect
// previously reviewed fixes from being silently reverted. Behavioral coverage
// of the contact endpoint lives in contact-route.test.mjs.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const read = async (path) => {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  return path === "../app/agency-home.tsx"
    ? source + await readFile(new URL("../app/components/PortfolioSection.tsx", import.meta.url), "utf8")
    : source;
};

test("homepage exposes content directly instead of using an iframe", async () => {
  const [page, homepage, plate] = await Promise.all([
    read("../app/page.tsx"),
    read("../app/agency-home.tsx"),
    read("../app/components/folio/HarbourPlate.tsx"),
  ]);

  assert.doesNotMatch(page, /<iframe\b/i);
  assert.match(homepage, /id="hero-heading"/);
  assert.match(homepage, /Websites built to generate more enquiries\./);
  assert.match(homepage, /id="contact"/);
  assert.match(plate, /prefers-reduced-motion/);
  assert.match(plate, /<picture>/);
  assert.doesNotMatch(homepage, /^"use client"/);
});

test("portfolio contains every required live project", async () => {
  const projects = await read("../app/project-data.ts");
  const requiredProjects = [
    "https://adelaidewholesaletyres.com.au/",
    "https://www.247trucktyreservices.com.au/",
    "https://www.maplerentals.com.au/",
    "https://www.galarentals.com.au/",
    "https://zqremovalsadelaide.com.au/",
    "https://mrkremovalsadelaide.com.au/",
    "https://www.decentdevelopment.com.au/",
    "https://milestonedevelopment.com.au/",
    "https://4point-concrete-website.vercel.app/",
    "https://www.1stclassexpress.com.au/",
    "https://www.hfremovalsadelaide.com.au/",
    "https://www.aftabandsons.com.au/",
    "https://247trucktyreservices.store/",
    "https://www.jufajaconstructions.com.au/",
  ];

  for (const project of requiredProjects) assert.match(projects, new RegExp(project.replaceAll(".", "\\.")));
});

test("every project ships a real preview image and routes visitors through a case study", async () => {
  const [projects, artwork, workPage, workIndexBody, caseStudy] = await Promise.all([
    read("../app/project-data.ts"),
    read("../app/project-artwork.tsx"),
    read("../app/work/page.tsx"),
    read("../app/components/WorkIndexBody.tsx"),
    read("../app/work/[slug]/page.tsx"),
  ]);

  const imageNames = [...projects.matchAll(/image: `\$\{assetBase\}\/([\w.-]+)/g)].map(([, name]) => name);
  assert.equal(imageNames.length, [...projects.matchAll(/slug: "/g)].length);
  assert.ok(imageNames.includes("ab-portfolio-jufaja-homes.webp"));
  assert.ok(imageNames.includes("ab-portfolio-adelaide-wholesale-tyres.webp"));
  assert.ok(imageNames.includes("ab-portfolio-1st-class-express.jpg"));
  assert.ok(imageNames.includes("ab-portfolio-hf-removals.jpg"));
  assert.ok(imageNames.includes("ab-portfolio-247-truck-tyre-services.jpg"));
  assert.ok(imageNames.includes("ab-portfolio-aftab-sons-transport.webp"));
  assert.ok(imageNames.includes("ab-portfolio-247-inventory-system.webp"));
  assert.doesNotMatch(projects, /image: null/);

  const { statSync } = await import("node:fs");
  for (const name of imageNames) {
    const asset = new URL(`../public/site/ab-digital-premium/assets/${name}`, import.meta.url);
    assert.ok(statSync(asset).size > 0, `${name} is missing`);
  }

  const [portfolio, showcaseSource] = await Promise.all([read("../app/components/PortfolioSection.tsx"), read("../app/components/ProjectShowcase.tsx")]);
  assert.match(showcaseSource, /View Case Study/);
  const exhibition = await read("../app/components/cinematic/ProjectExhibition.tsx");
  assert.match(portfolio, /<ProjectArtwork/);
  assert.match(exhibition, /href=\{`\/work\/\$\{active\.slug\}`\}/);
  assert.doesNotMatch(exhibition, /href=\{(?:active|project)\.url\}/);
  // Homepage and work index expose safe sibling Visit website links alongside the internal case-study link.
  for (const [name, source] of [["PortfolioSection", portfolio], ["WorkIndexBody", workIndexBody]]) {
    assert.match(source, /href=\{`\/work\/\$\{project\.slug\}`\}/, `${name} links to case study`);
    assert.match(source, /href=\{project\.url\}[\s\S]{0,120}target="_blank"[\s\S]{0,120}rel="noopener noreferrer"/, `${name} opens external site safely`);
    assert.match(source, /opens in a new tab/, `${name} announces new tab`);
  }
  assert.doesNotMatch(workPage, /href=\{project\.url\}/);
  assert.match(caseStudy, /href=\{project\.url\}[\s\S]{0,120}target="_blank"[\s\S]{0,120}rel="noopener noreferrer"/);
  assert.match(caseStudy, /opens in a new tab/);
  assert.doesNotMatch(artwork, /project-cover/);
});

test("Three.js is delayed, constrained on smaller devices and paused off screen", async () => {
  const [experience, canvas] = await Promise.all([
    read("../app/components/Hero3DExperience.tsx"),
    read("../app/components/Hero3DCanvas.tsx"),
  ]);
  assert.match(experience, /requestIdleCallback/);
  assert.match(experience, /max-width: 720px/);
  assert.match(experience, /mobileQuery\.matches/);
  // Mode selection lives in hero-3d-config.ts; every constraint resolves to the static fallback.
  assert.match(experience, /selectHero3DMode\(/);
  const { selectHero3DMode } = await import("../app/components/hero-3d-config.ts");
  const desktop = { ready: true, stageVisible: true, documentHidden: false, activated: false, prefersReducedMotion: false, isMobileViewport: false, isTabletViewport: false, isCoarsePointer: false, saveData: false };
  assert.equal(selectHero3DMode(desktop), "desktop");
  for (const constraint of ["prefersReducedMotion", "isMobileViewport", "isCoarsePointer", "saveData", "documentHidden"]) {
    assert.equal(selectHero3DMode({ ...desktop, [constraint]: true }), "fallback", constraint);
  }
  assert.equal(selectHero3DMode({ ...desktop, stageVisible: false }), "fallback", "off-screen stage");
  assert.equal(selectHero3DMode({ ...desktop, hardwareConcurrency: 2 }), "fallback", "two-core devices");
  assert.match(canvas, /IntersectionObserver/);
  assert.match(canvas, /visibilitychange/);
  assert.match(canvas, /cancelAnimationFrame/);
  assert.match(canvas, /visibilityObserver\.disconnect/);
  assert.match(canvas, /renderer\.forceContextLoss\(\)/);
  assert.match(canvas, /Math\.min\(window\.devicePixelRatio, 1\.5\)/);
  assert.match(canvas, /\.dispose\(\)/);
  assert.match(canvas, /pointerEvents: "none"/);
});

test("premium motion remains present while mobile rendering is constrained", async () => {
  const [homepage, experience, canvas, styles] = await Promise.all([
    read("../app/agency-home.tsx"),
    read("../app/components/folio/HarbourPlate.tsx"),
    read("../app/components/folio/harbour-scene.ts"),
    read("../app/styles/folio-home.css"),
  ]);

  assert.match(homepage, /<HeroProjectStage\b/);
  assert.doesNotMatch(homepage, /hero-marquee-track|<Hero3DExperience|<HarbourPlate/);
  assert.match(styles, /\.folio-ticker-control\[data-ready="true"\][^{}]*\{\s*animation: folio-marquee/);
  assert.match(styles, /@keyframes folio-marquee[\s\S]*?translateX\(-50%\)/);
  assert.match(experience, /!compact\.matches && !connection\?\.saveData/);
  assert.match(experience, /await import\("\.\/harbour-scene"\)/);
  assert.match(canvas, /Math\.min\(devicePixelRatio \|\| 1,/);
  assert.match(canvas, /failIfMajorPerformanceCaveat: true/);
  assert.doesNotMatch(canvas, /TorusKnotGeometry|Math\.random/);
  assert.match(canvas, /new Texture\(image\)/);
  assert.match(canvas, /new PlaneGeometry\(/);
  assert.match(canvas, /renderer\.forceContextLoss\(\)/);
});

test("homepage interactive work is isolated and pauses when hidden", async () => {
  const [homepage, showcase, contact] = await Promise.all([
    read("../app/agency-home.tsx"),
    read("../app/components/ProjectShowcase.tsx"),
    read("../app/components/ContactForm.tsx"),
  ]);

  assert.doesNotMatch(homepage, /useState|useEffect|setInterval/);
  assert.match(showcase, /IntersectionObserver/);
  assert.match(showcase, /document\.visibilityState/);
  // At most three distinct slides support the exit crossfade and idle preload.
  assert.match(showcase, /new Set\(nextSlideReady \? \[slides\.previous, activeSlide, nextSlide\] : \[activeSlide\]\)/);
  assert.match(showcase, /aria-hidden=\{!isActive\}/);
  assert.match(showcase, /tabIndex=\{isActive \? 0 : -1\}/);
  assert.match(showcase, /requestIdleCallback\(ready/);
  assert.match(showcase, /window\.clearInterval/);
  assert.match(contact, /fetch\("\/api\/contact"/);
});

test("stack ledger derives every count from the canonical registry", async () => {
  const [homepage, ledger] = await Promise.all([
    read("../app/agency-home.tsx"),
    read("../app/components/StackLedger.tsx"),
  ]);
  assert.doesNotMatch(homepage, /<StackLedger/);
  assert.match(homepage, /\{projects\.length\}/);
  assert.match(ledger, /projects\.filter\(\(project\) => project\.techStack\.some/);
  assert.match(ledger, /const total = projects\.length/);
  assert.match(ledger, /projectDestinationLabel\(lead\)/);
  // Counts and totals must never be typed in by hand.
  assert.doesNotMatch(ledger, /\b\d+ (?:of|\/) \d+\b/);
  assert.match(ledger, /<caption(?:\s[^>]*)?>/);
  assert.match(ledger, /<th scope="row">/);
});

test("project count copy is derived from the canonical registry", async () => {
  const [homepage, workIndexBody, studioAbout] = await Promise.all([
    read("../app/agency-home.tsx"),
    read("../app/components/WorkIndexBody.tsx"),
    read("../app/components/studio/StudioAbout.tsx"),
  ]);
  assert.match(homepage, /\{projects\.length\} projects/);
  assert.match(studioAbout, /<dt>Published case studies<\/dt>\s*<dd[^>]*>\{projects\.length\}<\/dd>/);
  assert.doesNotMatch(studioAbout, /<dd[^>]*>\d+<\/dd>/);
  assert.match(workIndexBody, /\{projects\.length\} projects/);
  assert.match(workIndexBody, /projectDestinationLabel\(project\)/);
  assert.match(await read("../app/project-data.ts"), /project\.kind === "software"/);
  assert.match(await read("../app/work/[slug]/page.tsx"), /projectVisitLabel\(project\)/);
  assert.doesNotMatch(homepage, /\b(?:seven|eight)\b/i);
  assert.doesNotMatch(await read("../app/globals.css"), /grid-template-columns: repeat\(6, 1fr\)/);
});

test("reviewed design issues remain remediated", async () => {
  const [homepage, showcase, chrome, servicePage, styles, homeStyles] = await Promise.all([
    read("../app/agency-home.tsx"),
    read("../app/components/ProjectShowcase.tsx"),
    read("../app/site-chrome.tsx"),
    // The detail template renders its FAQ and evidence sections through service-sections.tsx.
    Promise.all([read("../app/services/[slug]/page.tsx"), read("../app/services/service-sections.tsx")]).then((parts) => parts.join("\n")),
    read("../app/globals.css"),
    read("../app/styles/folio-home.css"),
  ]);

  assert.doesNotMatch(homepage, /hero-brand-art/);
  assert.match(homepage, /<HeroProjectStage\b/);
  assert.doesNotMatch(homepage, /<LiveTicker/);
  assert.match(showcase, /sliderPreferencePaused \|\| hovered \|\| focused \|\| !isVisible \|\| !isPageVisible/);
  assert.match(showcase, /onMouseEnter=\{\(\) => setHovered\(true\)\}/);
  assert.match(showcase, /onMouseLeave=\{\(\) => setHovered\(false\)\}/);
  assert.match(showcase, /onFocusCapture=\{\(\) => setFocused\(true\)\}/);
  assert.match(showcase, /!event\.currentTarget\.contains\(event\.relatedTarget\)[\s\S]*?setFocused\(false\)/);
  assert.match(showcase, /setSliderPauseOverride\(true\)/);
  assert.match(await read("../app/components/home/ServiceAccordion.tsx"), /\["\/services\/web-design-sydney"/);
  assert.match(chrome, /<ABBrandImage decorative eager/);
  assert.match(chrome, /AB Web Studio/);
  assert.match(servicePage, /<SiteHeader/);
  assert.match(servicePage, /<SiteFooter/);
  assert.match(servicePage, /Frequently asked questions/);
  assert.match(servicePage, /"@type": "FAQPage"/);
  assert.doesNotMatch(servicePage, /offers:\s*\{/);
  assert.match(servicePage, /images: \[\{/);
  assert.match(servicePage, /className="service-context"/);
  assert.match(servicePage, /Related services/);

  assert.match(styles, /\.button-primary,[^{]+\{[^}]*background: var\(--solid\);\s*color: var\(--on-solid\);/);
  assert.match(homeStyles, /\.folio-ticker-control \{[^}]*min-width: 44px;[^}]*min-height: 44px;/);
  assert.match(homeStyles, /\[aria-pressed="true"\][^{}]*\{\s*animation-play-state: paused;/);
  assert.match(styles, /\.site-nav > a \{[^}]*min-height: 44px;/);
  assert.doesNotMatch(styles, /font-size:\s*0\.[56]\d*rem/);
});

test("mobile navigation keeps keyboard focus within its open menu", async () => {
  const chrome = await read("../app/site-chrome.tsx");

  assert.match(chrome, /const navRef = useRef<HTMLElement>\(null\)/);
  assert.match(chrome, /event\.key !== "Tab" \|\| !menuOpen \|\| !navRef\.current/);
  assert.match(chrome, /const focusableItems = \[menuButtonRef\.current, \.\.\.navItems\]\.filter/);
  assert.match(chrome, /event\.preventDefault\(\);\s*lastItem\.focus\(\)/);
  assert.match(chrome, /event\.preventDefault\(\);\s*firstItem\.focus\(\{ preventScroll: true \}\)/);
  assert.match(chrome, /let focusFrame: number \| null = null/);
  assert.match(chrome, /window\.getComputedStyle\(firstLink\)\.visibility === "visible"/);
  assert.match(chrome, /document\.activeElement === firstLink/);
  assert.match(chrome, /firstLink\.focus\(\{ preventScroll: true \}\)/);
  assert.match(chrome, /ref=\{navRef\}/);
  assert.match(chrome, /className=\{`mobile-action-bar\$\{ctaShown \? " is-visible" : ""\}`\}/);
  // The bar is observer-driven (hero, conversion areas, occupied band): no scroll listeners or scrollY thresholds.
  assert.doesNotMatch(chrome, /addEventListener\("scroll", scheduleVisibilityUpdate|window\.scrollY > window\.innerHeight/);
  assert.match(chrome, /bandOccupants/);
  assert.match(chrome, /inert=\{!ctaShown\}/);
  assert.match(chrome, /const pathname = usePathname\(\)/);
  assert.match(chrome, /const visibleConversionAreas = new Set<Element>\(\)/);
  assert.equal(chrome.match(/getBoundingClientRect/g)?.length, 2, "only the menu-open snapshot reads trigger and section geometry");
  assert.equal(chrome.slice(chrome.indexOf("const handleMenuToggle"), chrome.indexOf("const handleNavLinkClick")).match(/getBoundingClientRect/g)?.length, 2);
  assert.match(chrome, /\}, \[pathname\]\);/);
});

test("SEO routes and metadata are configured", async () => {
  const [layout, robots, sitemap, llms, servicePage, services, footer] = await Promise.all([
    read("../app/layout.tsx"),
    read("../app/robots.ts"),
    read("../app/sitemap.ts"),
    read("../public/llms.txt"),
    Promise.all([read("../app/services/[slug]/page.tsx"), read("../app/services/service-sections.tsx")]).then((parts) => parts.join("\n")),
    read("../app/services/service-data.ts"),
    read("../app/site-footer.tsx"),
  ]);

  // Canonicals are per page; the root layout must not set one or the 404 page would inherit the home page's.
  assert.doesNotMatch(layout, /alternates: \{ canonical/);
  assert.match(await read("../app/page.tsx"), /alternates: \{ canonical: "\/" \}/);
  assert.doesNotMatch(await read("../app/not-found.tsx"), /canonical/);
  assert.match(layout, /application\/ld\+json/);
  assert.match(layout, /ProfessionalService/);
  assert.match(robots, /sitemap\.xml/);
  assert.match(sitemap, /priority: 1/);
  assert.match(sitemap, /servicePages/);
  assert.match(sitemap, /\/privacy/);
  assert.doesNotMatch(sitemap, /new Date\(\)/);
  assert.match(llms, /^# AB Web Studio/m);
  assert.match(llms, /https:\/\/www\.abwebstudio\.com\.au/);
  assert.doesNotMatch(llms, /Typical Pricing|Vercel Edge|Proven Portfolio/);
  assert.doesNotMatch(layout, /codex-preview|preconnect.*api\.resend/);
  assert.match(servicePage, /siteName: siteConfig\.name/);
  assert.match(servicePage, /"@type": "FAQPage"/);
  assert.doesNotMatch(servicePage, /availability:|priceCurrency:/);
  assert.doesNotMatch(services, /WCAG accessibility compliance|profitable, predictable|maintain search engine rankings|rapid technical issue resolution/);
  assert.match(footer, /servicePages\.map/);
  assert.match(footer, /footer-invitation/);
});

test("premium interaction layer is wired without heavy dependencies", async () => {
  const [homepage, styles, pointerFx, chrome, caseStudy, rawPackage] = await Promise.all([
    read("../app/agency-home.tsx"),
    read("../app/globals.css"),
    read("../app/components/pointer-fx.ts"),
    read("../app/site-chrome.tsx"),
    read("../app/work/[slug]/page.tsx"),
    read("../package.json"),
  ]);

  assert.match(homepage, /id="hero-heading"/);
  assert.match(homepage, /className="text-link" href="#work"/);
  assert.match(homepage, /<HeroProjectStage\b/);
  assert.doesNotMatch(homepage, /<RubyMotion|data-ruby-depth/);
  assert.doesNotMatch(homepage, /className="ruby-project-cta"[^>]*data-ruby-magnet/);
  assert.doesNotMatch(homepage, /project-ghost-index/);


  assert.match(pointerFx, /pointer: fine/);
  assert.match(pointerFx, /closest\("\[data-tilt\], \[data-magnetic\]"\)/);
  assert.match(pointerFx, /Math\.min\(4, motionTokens\.tilt\.maxDegrees\)/);
  assert.match(pointerFx, /finePointer\.matches && !reducedMotion\.matches/);
  assert.doesNotMatch(pointerFx, /cursor-ring|cursor-dot|style\.translate/);
  assert.match(pointerFx, /visibilitychange/);
  assert.doesNotMatch(styles, /cursor:\s*none/);

  assert.match(chrome, /aria-controls="primary-navigation"/);
  assert.match(styles, /\.site-header \{[^}]*position: sticky/);

  assert.match(caseStudy, /case-study-meta/);
  assert.match(caseStudy, /01 \/ Business challenge/);
  assert.match(caseStudy, /data-cursor="VISIT"/);
  const [serviceIndex, compositions] = await Promise.all([
    read("../app/components/ServiceIndex.tsx"),
    read("../app/styles/folio-services.css"),
  ]);
  assert.match(serviceIndex, /services-index-row gr-svc-row/);
  assert.match(compositions, /\.gr-svc-row/);

  const pkg = JSON.parse(rawPackage);
  for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
    assert.doesNotMatch(name, /gsap|framer-motion|locomotive-scroll|lenis/i);
  }
});

test("Folio foregrounds and filled controls use contrast-safe token pairs", async () => {
  const [styles, { folio }] = await Promise.all([read("../app/globals.css"), import("../app/folio.ts")]);
  const luminance = (hex) => hex.slice(1).match(/../g).map((part) => {
    const v = parseInt(part, 16) / 255;
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  }).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
  const pairs = [
    [folio.heading, folio.bg],
    [folio.body, folio.bg],
    [folio.secondary, folio.bg],
    [folio.brand, folio.bg],
    [folio.brand, folio.bgAlt],
    [folio.brand, folio.bgTint],
    [folio.error, folio.bg],
    [folio.success, folio.bg],
    [folio.warning, folio.bg],
    ["#FFFFFF", folio.brand],
    ["#FFFFFF", folio.brandHover],
    ["#FFFFFF", folio.brandActive],
    [folio.darkText, folio.darkBg],
    [folio.darkSecondary, folio.darkBg],
    [folio.brandOnDark, folio.darkBg],
  ];
  for (const [foreground, background] of pairs) {
    const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
    assert.ok((light + .05) / (dark + .05) >= 4.5, `${foreground} on ${background}`);
  }
  assert.match(styles, /:root \{[\s\S]*?--solid: var\(--brand\);\s*--on-solid: #FFFFFF;/);
  assert.match(styles, /\.paper,[\s\S]*?--solid: var\(--brand\);\s*--on-solid: #FFFFFF;/);
  assert.match(styles, /\.button-primary,[^{]+\{[^}]*background: var\(--solid\);\s*color: var\(--on-solid\);/);
  assert.match(styles, /\.mobile-action-bar\s*\{\s*display: none/);
});

test("llms.txt stays in sync with the canonical project registry", async () => {
  const { projects } = await import("../app/project-data.ts");
  const llms = await read("../public/llms.txt");

  assert.match(llms, /See the Work index for the current project count/);
  const { servicePages } = await import("../app/services/service-data.ts");
  assert.match(llms, new RegExp(`Selected Portfolio: ${projects.length} digital projects`), "llms.txt project count drifted from the registry");
  assert.match(llms, new RegExp(`Index of all ${servicePages.length} services`), "llms.txt service count drifted from the registry");
  for (const service of servicePages) {
    assert.ok(llms.includes(`/services/${service.slug})`), `llms.txt is missing the ${service.slug} service page`);
  }
  assert.ok(llms.includes("abwebstudio.com.au/studio)"), "llms.txt is missing the /studio page");
  for (const project of projects) {
    assert.ok(llms.includes(project.name), `llms.txt is missing ${project.name}`);
    assert.ok(llms.includes(project.url), `llms.txt is missing ${project.name} (${project.url})`);
  }
});

test("homepage service pillars cover every service page exactly once", async () => {
  const { servicePages, serviceDisciplines } = await import("../app/services/service-data.ts");
  assert.ok(Array.isArray(serviceDisciplines), "serviceDisciplines must be exported from the service registry");
  const linked = serviceDisciplines.flatMap((discipline) => discipline.services);
  assert.deepEqual([...linked].sort(), servicePages.map((service) => service.slug).sort());
});

test("service featured projects resolve to canonical project slugs", async () => {
  const { servicePages } = await import("../app/services/service-data.ts");
  const { findProject } = await import("../app/project-data.ts");

  for (const service of servicePages) {
    assert.ok(
      findProject(service.featuredProject),
      `${service.slug} references unknown project slug "${service.featuredProject}"`,
    );
  }
});

test("services index page exists and is wired into SEO routes", async () => {
  const [servicesIndex, sitemap] = await Promise.all([
    read("../app/services/page.tsx"),
    read("../app/sitemap.ts"),
  ]);

  assert.match(servicesIndex, /canonical: "\/services"/);
  assert.match(servicesIndex, /"@type": "CollectionPage"/);
  assert.match(servicesIndex, /aria-label="Breadcrumb"/);
  assert.match(servicesIndex, /servicePages\.map/);
  assert.match(sitemap, /\/services`/);
});

test("contact form posts to the protected server endpoint", async () => {
  const [contactForm, route] = await Promise.all([
    read("../app/components/ContactForm.tsx"),
    read("../app/api/contact/route.ts"),
  ]);
  assert.match(contactForm, /fetch\("\/api\/contact"/);
  assert.match(contactForm, /method="post" action="\/api\/contact"/);
  assert.match(contactForm, /<noscript>/);
  assert.match(contactForm, /\.contact-form \.form-grid/);
  assert.match(contactForm, /mailto:\$\{siteConfig\.email\}/);
  assert.doesNotMatch(contactForm, /window\.location\.assign/);
  // The optional business field must never reuse the honeypot's name, or the
  // route would silently discard every real enquiry that fills it in.
  assert.match(contactForm, /Get a free quote/);
  assert.doesNotMatch(contactForm, /<details className="enquiry-details"/);
  assert.match(contactForm, /name="phone"/);
  assert.match(contactForm, /name="business"/);
  assert.equal([...contactForm.matchAll(/name="company"/g)].length, 1);
  assert.match(contactForm, /<div className="form-trap" aria-hidden="true" style=\{\{ display: "none" \}\}>/);
  // Service chips are native checkboxes on both forms; their choices travel as one validated array,
  // and "Not sure yet" stays exclusive in the browser as well as in the route.
  assert.match(contactForm, /<input type="checkbox" name="service"/);
  assert.doesNotMatch(contactForm, /type=\{simplified \? "radio"/);
  assert.match(contactForm, /keepUnsureExclusive\(formRef\.current, field\)/);
  assert.match(contactForm, /formData\.getAll\("service"\)/);
  assert.match(route, /function selectedServices/);
  assert.match(route, /tooLong\(payload, "business", 160\)/);
  assert.match(route, /RESEND_API_KEY/);
  assert.match(route, /allowedOrigin/);
  assert.match(route, /withinRateLimit/);
  assert.match(route, /company/);
  assert.match(route, /readPayload/);
  assert.match(route, /MAX_BODY_BYTES/);
});

test("Vercel configuration uses the Next.js production build", async () => {
  const [rawVercelConfig, rawPackage, eslintConfig, nextConfig] = await Promise.all([
    read("../vercel.json"),
    read("../package.json"),
    read("../eslint.config.mjs"),
    read("../next.config.ts"),
  ]);
  const vercelConfig = JSON.parse(rawVercelConfig);
  const packageJson = JSON.parse(rawPackage);

  assert.equal(vercelConfig.framework, "nextjs");
  assert.equal(vercelConfig.installCommand, "npm ci");
  assert.equal(vercelConfig.buildCommand, "npm run build");
  assert.match(packageJson.scripts.build, /next build$/);
  assert.equal(packageJson.scripts.verify, "npm run lint && npm run typecheck && npm test");
  assert.equal(packageJson.scripts.lint, "eslint . --ignore-pattern dist --ignore-pattern .next --ignore-pattern test-results --ignore-pattern .remember");
  assert.equal(packageJson.scripts.typecheck, "node scripts/typecheck.mjs");
  assert.match(await read("../scripts/typecheck.mjs"), /next[\\/]dist[\\/]bin[\\/]next/);
  assert.match(nextConfig, /const isDevelopment = process\.env\.NODE_ENV === "development"/);
  assert.match(nextConfig, /script-src 'self' 'unsafe-inline'.*isDevelopment.*'unsafe-eval'/);
  assert.doesNotMatch(nextConfig, /script-src 'self' 'unsafe-inline' 'unsafe-eval'/);
  assert.match(nextConfig, /"object-src 'none'"/);
  assert.match(nextConfig, /"base-uri 'self'"/);
  assert.match(nextConfig, /"form-action 'self'"/);
  assert.match(nextConfig, /"frame-ancestors 'self'"/);
  for (const generatedDirectory of [".sites-runtime", ".agents", ".codex", ".claude"]) {
    assert.ok(eslintConfig.includes(`"${generatedDirectory}/**"`));
  }
});

test("typography is self-hosted so every platform gets the intended pairing", async () => {
  const [layout, styles, nextConfig] = await Promise.all([
    read("../app/layout.tsx"),
    read("../app/globals.css"),
    read("../next.config.ts"),
  ]);
  assert.match(layout, /from "next\/font\/local"/);
  assert.match(layout, /variable: "--font-sans"/);
  assert.match(layout, /<html[^>]*className=\{sansFont\.variable\}/);
  assert.match(styles, /--font-display: var\(--font-sans\);/);
  assert.match(styles, /body\s*\{\s*font:[^;]*var\(--font-sans\)/);
  assert.match(styles, /h1, h2, h3, [^}]*var\(--font-display\)/);
  assert.match(styles, /--font-mono: ui-monospace/);
  // next/font serves files same-origin, which the CSP must continue to allow.
  assert.match(nextConfig, /"font-src 'self'/);
});

test("portfolio frames reserve intrinsic proportions across homepage, index and case studies", async () => {
  for (const file of ["PortfolioSection.tsx", "WorkIndexBody.tsx", "../work/[slug]/page.tsx"]) {
    const source = await read(`../app/components/${file}`);
    assert.ok(source.includes("aspectRatio: projectArtworkRatio(project)"), file);
    assert.match(source, /<ProjectArtwork[\s\S]{0,80}project=\{project\}/);
  }
  const artwork = await read("../app/project-artwork.tsx");
  assert.match(artwork, /artworkDimensions\(projectArtworkRatio\(project\)\)/);
  assert.match(artwork, /width=\{width\}\s+height=\{height\}/);
});

test("service heroes carry decorative real project evidence", async () => {
  const [servicePage, servicesIndex] = await Promise.all([
    read("../app/services/[slug]/page.tsx"),
    read("../app/services/page.tsx"),
  ]);
  for (const source of [servicePage, servicesIndex]) {
    assert.match(source, /className="service-hero-copy\b/);
    assert.match(source, /<figure className="service-hero-visual cinema-service-cover">/);
  }
  assert.match(servicePage, /project=\{featuredProject\}/);
});

test("hero content paints immediately without an intro overlay or hydration suppression", async () => {
  const [page, layout] = await Promise.all([read("../app/page.tsx"), read("../app/layout.tsx")]);
  assert.doesNotMatch(page, /IntroReveal|BrandIntro|setTimeout/);
  assert.doesNotMatch(layout, /suppressHydrationWarning/);
  assert.match(page, /AgencyHome/);
});

test("reduced motion removes the headline rise entirely", async () => {
  const styles = await read("../app/motion.css");
  assert.match(styles, /@media \(prefers-reduced-motion: no-preference\)[\s\S]*?\.folio-arrival \{ animation:/);
  assert.equal(styles.match(/\.folio-arrival/g)?.length, 1);
});

test("phones never initialise WebGL and 3D waits for idle", async () => {
  const experience = await read("../app/components/Hero3DExperience.tsx");
  assert.match(experience, /matchMedia\("\(max-width: 720px\)"\)/);
  assert.match(experience, /isMobileViewport: mobileQuery\.matches/);
  assert.match(experience, /isCoarsePointer: coarseQuery\.matches/);
  assert.match(experience, /saveData: [^,\n]*saveData/);
  assert.match(experience, /matchMedia\("\(pointer: coarse\)"\)/);
  assert.match(experience, /requestIdleCallback/);
  assert.match(experience, /dynamic\(/);
});

test("production builds do not reuse a Turbopack filesystem cache", async () => {
  // A restored build cache once deployed new HTML with a stale stylesheet.
  const nextConfig = await read("../next.config.ts");
  assert.match(nextConfig, /turbopackFileSystemCacheForBuild: false/);
});

test("below-fold artwork defers image loading and reserves space without deferring the enquiry form", async () => {
  const [artwork, feature, formStyles] = await Promise.all([
    read("../app/project-artwork.tsx"),
    read("../app/components/HomeStudioFeature.tsx"),
    read("../app/styles/folio-enquiry.css"),
  ]);
  assert.match(artwork, /loading=\{priority \? undefined : "lazy"\}/);
  assert.match(feature, /width=\{1440\}\s+height=\{900\}[\s\S]{0,120}loading="lazy"/);
  assert.doesNotMatch(formStyles, /content-visibility:\s*auto/);
});

test("anchor jumps re-align once offscreen sections have rendered", async () => {
  const [layout, settle] = await Promise.all([
    read("../app/layout.tsx"),
    read("../app/components/AnchorSettle.tsx"),
  ]);
  assert.match(layout, /<AnchorSettle \/>/);
  assert.match(settle, /scrollPaddingTop/);
  assert.match(settle, /behavior: "instant"/);
  // User input always wins over the automatic correction.
  assert.match(settle, /\["wheel", "touchstart", "keydown", "pointerdown"\]/);
  assert.match(settle, /passes >= 2/);
});

test("the shared layout loads one variable sans; only the homepage adds its mono and italic faces", async () => {
  const [layout, home] = await Promise.all([read("../app/layout.tsx"), read("../app/page.tsx")]);
  assert.match(layout, /schibsted-grotesk\.woff2",\s*weight: "400 700"/);
  assert.equal(layout.match(/localFont\(/g)?.length, 1);
  // Homepage-only face: deferred IBM Plex Mono for indexes and counters.
  assert.equal(home.match(/localFont\(/g)?.length, 2);
  assert.match(home, /instrument-serif-italic\.woff2/);
  assert.match(home, /ibmplexmono-normal-400\.woff2/);
  assert.match(home, /display: "swap"/);
  assert.doesNotMatch(home, /bodonimoda/i);
});

test("icons come from one tree-shaken library through named imports", async () => {
  const [rawPackage, icons, home] = await Promise.all([
    read("../package.json"),
    read("../app/icons.tsx"),
    read("../app/agency-home.tsx"),
  ]);
  const pkg = JSON.parse(rawPackage);
  assert.ok(pkg.dependencies["lucide-react"]);
  for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
    assert.doesNotMatch(name, /phosphor|react-icons|heroicons|fontawesome/i);
  }
  assert.match(icons, /from "lucide-react"/);
  assert.doesNotMatch(icons + home, /import \* as \w+ from "lucide-react"/);
  // CTAs use the shared arrow, not Unicode glyphs.
  assert.doesNotMatch(home, /[↗↘→←]/);
});

test("Tailwind only scans app source, keeping unused utilities out of critical CSS", async () => {
  const styles = await read("../app/globals.css");
  assert.match(styles, /@import "tailwindcss" source\(none\);\s*\n@source "\.\/";/);
});

test("the studio interface inherits the shared Folio type, palette and focus styles", async () => {
  const [layout, studio, layer] = await Promise.all([
    read("../app/layout.tsx"),
    read("../app/studio/studio.module.css"),
    read("../app/globals.css"),
  ]);

  assert.match(layout, /variable: "--font-sans"/);
  assert.match(layer, /--font-display: var\(--font-sans\);/);
  assert.match(studio, /\.entry h1 \{[^}]*var\(--font-display\)/);
  assert.match(studio, /\.control[s] \{[^}]*var\(--ink-soft\)/);
  assert.match(studio, /\.stage :focus-visible,[\s\S]*?outline: 2px solid var\(--paper\)/);
  assert.match(layer, /:focus-visible\s*\{\s*outline:\s*2px solid var\(--accent\)/);
});

test("second-pass compositions: real pages, varied portfolio and case-study systems", async () => {
  const [sitemap, chrome, about, contact, workBody, caseStudy, compositions, home] = await Promise.all([
    read("../app/sitemap.ts"),
    read("../app/site-chrome.tsx"),
    read("../app/about/page.tsx"),
    read("../app/contact/page.tsx"),
    read("../app/components/WorkIndexBody.tsx"),
    read("../app/work/[slug]/page.tsx"),
    read("../app/styles/folio-work.css"),
    read("../app/agency-home.tsx"),
  ]);

  // About and Contact are real, indexable routes reached from the primary nav.
  for (const route of ["/about", "/contact"]) assert.match(sitemap, new RegExp(`\\$\\{siteConfig\\.url\\}${route}`));
  assert.match(chrome, /href="\/work"/);
  assert.match(chrome, /href="\/services"/);
  assert.match(chrome, /href="\/about"/);
  assert.doesNotMatch(chrome, /className="nav-cta" href="\/contact"/);
  assert.match(chrome, /href="\/contact"[^>]*>Contact<\/Link>/);
  assert.match(about, /canonical: "\/about"/);
  assert.match(contact, /canonical: "\/contact"/);
  assert.match(contact, /<ContactForm\b[^>]*\/>/);
  assert.match(contact, /id="contact"/);

  // The work index composes distinct presentations instead of one card.
  for (const type of ["feature", "split", "split-reverse", "pair", "system"]) {
    assert.match(workBody, new RegExp(`"${type}"`));
    assert.match(compositions, new RegExp(`\\.gr-wi-block--${type}`));
  }

  // Case studies alternate between three presentations.
  assert.match(caseStudy, /"system" : currentIndex % 2 === 0 \? "cinematic" : "split"/);
  assert.match(compositions, /\.gr-cs--split/);
  assert.match(compositions, /\.gr-cs--system/);

  // Homepage services link every canonical service page from the accordion.
  assert.match(home, /<ServiceAccordion \/>/);
  const accordion = await read("../app/components/home/ServiceAccordion.tsx");
  assert.match(accordion, /group\.links\.map\(/);
  const { servicePages } = await import("../app/services/service-data.ts");
  for (const service of servicePages) {
    assert.ok(accordion.includes(`/services/${service.slug}`), `homepage services missing ${service.slug}`);
  }

  // Decorative motion is opt-in; layout and links never depend on it.
  assert.match(compositions, /prefers-reduced-motion: no-preference/);
});

test("hero headline stays on the display scale, showcase images fit their slot and the ticker has no pause toggle", async () => {
  const [stage, showcase, ticker] = await Promise.all([
    read("../app/gilt-ruby-stage.css"),
    read("../app/components/ProjectShowcase.tsx"),
    read("../app/components/LiveTicker.tsx"),
  ]);

  // The supporting-hero override must not shrink the headline to a fixed small cap
  // or squeeze it into the old 11ch measure.
  assert.doesNotMatch(stage, /\.studio-supporting-hero \.stage-title \{[^}]*font-size: clamp\(32px/);
  assert.match(stage, /\.studio-supporting-hero \.stage-title \{ max-width: none; \}/);

  // `sizes` describes the real slot (~92vw until the 1182px container cap) so the
  // browser does not pick a file too small for it.
  assert.match(showcase, /sizes="\(max-width: 1286px\) 92vw, 1182px"/);

  // Motion plays by default: there are no pause or play toggles on the ticker.
  assert.doesNotMatch(ticker, /live-ticker-toggle|Pause featured projects/);
  assert.doesNotMatch(stage, /live-ticker-toggle/);
});

test("production app sources do not reintroduce terracotta as gold", async () => {
  const app = new URL("../app/", import.meta.url);
  const retired = /ef8d6a|239\s*,\s*141\s*,\s*106|d16f4c|209\s*,\s*111\s*,\s*76|f5a88c|b8522d|8a3516|f8bbaf|f6caba|193\s*,\s*47\s*,\s*18/i;
  const hits = [];
  async function scan(directory, path = "app/") {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const relative = path + entry.name;
      if (relative === "app/preview") continue;
      if (entry.isDirectory()) await scan(new URL(entry.name + "/", directory), relative + "/");
      if (entry.isFile()) {
        const source = await readFile(new URL(entry.name, directory), "utf8");
        const match = retired.exec(source);
        if (match) hits.push(relative + ":" + (source.slice(0, match.index).split("\n").length) + " " + match[0]);
      }
    }
  }
  await scan(app);
  assert.deepEqual(hits, []);
});
