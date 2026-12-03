// Source-regression guards: fast assertions over source text that protect
// previously reviewed fixes from being silently reverted. Behavioral coverage
// of the contact endpoint lives in contact-route.test.mjs.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const read = async (path) => {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  if (path === "../app/compositions.css") {
    return source
      + await readFile(new URL("../app/work/compositions.css", import.meta.url), "utf8")
      + await readFile(new URL("../app/interior-compositions.css", import.meta.url), "utf8");
  }
  return path === "../app/agency-home.tsx"
    ? source + await readFile(new URL("../app/components/PortfolioSection.tsx", import.meta.url), "utf8")
    : source;
};

test("homepage exposes content directly instead of using an iframe", async () => {
  const [page, homepage, showcase, heroExperience] = await Promise.all([
    read("../app/page.tsx"),
    read("../app/agency-home.tsx"),
    read("../app/components/ProjectShowcase.tsx"),
    read("../app/components/Hero3DExperience.tsx"),
  ]);

  assert.doesNotMatch(page, /<iframe\b/i);
  assert.match(homepage, /id="hero-heading"/);
  assert.match(homepage, /ruby-title-row">Premium websites/);
  assert.match(homepage, /<em>Real business growth\.<\/em>/);
  assert.match(homepage, /AI automation and digital solutions/);
  assert.match(homepage, /id="contact"/);
  assert.match(showcase, /aria-roledescription="carousel"/);
  assert.match(heroExperience, /prefers-reduced-motion/);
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
  const [projects, homepage, artwork, workPage, workIndexBody, caseStudy] = await Promise.all([
    read("../app/project-data.ts"),
    read("../app/agency-home.tsx"),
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
  assert.doesNotMatch(portfolio, /href=\{project\.url\}/);
  assert.doesNotMatch(homepage, /href=\{project\.url\}/);
  assert.doesNotMatch(workPage, /href=\{project\.url\}/);
  assert.doesNotMatch(workIndexBody, /href=\{project\.url\}/);
  assert.match(workIndexBody, /href=\{`\/work\/\$\{project\.slug\}`\}/);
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
  assert.match(experience, /setMode\("fallback"\)/);
  assert.match(experience, /connection\?\.saveData/);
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
    read("../app/components/Hero3DExperience.tsx"),
    read("../app/components/Hero3DCanvas.tsx"),
    read("../app/globals.css"),
  ]);

  assert.match(homepage, /<HeroWorkWall \/>/);
  assert.doesNotMatch(homepage, /hero-marquee-track|<Hero3DExperience/);
  assert.match(styles, /\.hero-marquee-track\s*\{[\s\S]*?width: max-content;[\s\S]*?animation: hero-marquee-scroll 24s linear infinite;/);
  assert.match(styles, /@keyframes hero-marquee-scroll[\s\S]*?translate3d\(-50%, 0, 0\)/);
  assert.match(experience, /if \(constrainedDevice\) \{\s*setMode\("fallback"\)/);
  assert.match(experience, /else if \(tabletQuery\.matches\)/);
  assert.match(canvas, /Math\.min\(window\.devicePixelRatio, 1\.25\)/);
  assert.doesNotMatch(canvas, /TorusKnotGeometry|Math\.random/);
  assert.match(canvas, /ab-hero-monogram\.webp/);
  assert.match(canvas, /new THREE\.PlaneGeometry\(/);
  assert.match(styles, /\.service-card\s*\{\s*min-height: 0;/);
  assert.match(styles, /@media \(max-width: 960px\) and \(orientation: landscape\)/);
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
  assert.match(studioAbout, /<dt>Project case studies<\/dt>\s*<dd[^>]*>\{projects\.length\}<\/dd>/);
  assert.doesNotMatch(studioAbout, /<dd[^>]*>\d+<\/dd>/);
  assert.match(workIndexBody, /\{projects\.length\} projects/);
  assert.match(workIndexBody, /projectDestinationLabel\(project\)/);
  assert.match(await read("../app/project-data.ts"), /project\.kind === "software"/);
  assert.match(await read("../app/work/[slug]/page.tsx"), /projectVisitLabel\(project\)/);
  assert.doesNotMatch(homepage, /\b(?:seven|eight)\b/i);
  assert.doesNotMatch(await read("../app/globals.css"), /grid-template-columns: repeat\(6, 1fr\)/);
});

test("reviewed design issues remain remediated", async () => {
  const [homepage, showcase, chrome, servicePage, styles] = await Promise.all([
    read("../app/agency-home.tsx"),
    read("../app/components/ProjectShowcase.tsx"),
    read("../app/site-chrome.tsx"),
    // The detail template renders its FAQ and evidence sections through service-sections.tsx.
    Promise.all([read("../app/services/[slug]/page.tsx"), read("../app/services/service-sections.tsx")]).then((parts) => parts.join("\n")),
    read("../app/globals.css"),
  ]);

  assert.doesNotMatch(homepage, /hero-brand-art/);
  assert.match(homepage, /<HeroWorkWall \/>/);
  assert.doesNotMatch(homepage, /<LiveTicker/);
  assert.match(showcase, /sliderPreferencePaused \|\| hovered \|\| focused \|\| !isVisible \|\| !isPageVisible/);
  assert.match(showcase, /onMouseEnter=\{\(\) => setHovered\(true\)\}/);
  assert.match(showcase, /onMouseLeave=\{\(\) => setHovered\(false\)\}/);
  assert.match(showcase, /onFocusCapture=\{\(\) => setFocused\(true\)\}/);
  assert.match(showcase, /!event\.currentTarget\.contains\(event\.relatedTarget\)[\s\S]*?setFocused\(false\)/);
  assert.match(showcase, /setSliderPauseOverride\(true\)/);
  assert.match(homepage, /href=\{`\/services\/\$\{service\.slug\}`\}/);
  assert.match(homepage, /className="ruby-service-row" href=\{\x60\/services\/\$\{service\.slug\}\x60\}/);
  assert.match(chrome, /<ABBrandImage decorative eager navigation/);
  assert.match(chrome, /AB Web Studio/);
  assert.match(servicePage, /<SiteHeader/);
  assert.match(servicePage, /<SiteFooter/);
  assert.match(servicePage, /Frequently asked questions/);
  assert.match(servicePage, /"@type": "FAQPage"/);
  assert.doesNotMatch(servicePage, /offers:\s*\{/);
  assert.match(servicePage, /images: \[\{/);
  assert.match(servicePage, /className="service-context"/);
  assert.match(servicePage, /Related services/);

  assert.match(styles, /\.button-primary\s*\{\s*background: var\(--red\);\s*color: var\(--white\);/);
  assert.match(styles, /\.slider-controls button\s*\{[\s\S]*?min-width: 44px;[\s\S]*?height: 44px;/);
  assert.match(styles, /\.slider-tabs button\s*\{[\s\S]*?min-height: 44px;/);
  assert.match(styles, /\.hero-marquee\s*\{[\s\S]*?background: var\(--red\);\s*color: var\(--white\);/);
  assert.doesNotMatch(styles, /\.slider-controls \.pause-control\s*\{\s*display: none;/);
  assert.match(styles, /--type-action: 0\.875rem/);
  assert.match(styles, /\.site-nav a\s*\{[\s\S]*?font-size: var\(--type-action\)/);
  assert.doesNotMatch(styles, /font-size:\s*0\.[56]\d*rem/);
});

test("mobile navigation keeps keyboard focus within its open menu", async () => {
  const chrome = await read("../app/site-chrome.tsx");

  assert.match(chrome, /const navRef = useRef<HTMLElement>\(null\)/);
  assert.match(chrome, /event\.key !== "Tab" \|\| !menuOpen \|\| !navRef\.current/);
  assert.match(chrome, /const focusableItems = \[menuButtonRef\.current, \.\.\.navItems\]\.filter/);
  assert.match(chrome, /event\.preventDefault\(\);\s*lastItem\.focus\(\)/);
  assert.match(chrome, /event\.preventDefault\(\);\s*firstItem\.focus\(\)/);
  assert.match(chrome, /let focusFrame: number \| null = null/);
  assert.match(chrome, /window\.getComputedStyle\(firstLink\)\.visibility === "visible"/);
  assert.match(chrome, /document\.activeElement === firstLink/);
  assert.match(chrome, /firstLink\.focus\(\)/);
  assert.match(chrome, /ref=\{navRef\}/);
  assert.match(chrome, /className=\{`mobile-project-cta\$\{ctaShown \? " is-visible" : ""\}`\}/);
  // The bar is observer-driven (hero, conversion areas, occupied band): no scroll listeners or scrollY thresholds.
  assert.doesNotMatch(chrome, /addEventListener\("scroll", scheduleVisibilityUpdate|window\.scrollY > window\.innerHeight/);
  assert.match(chrome, /bandOccupants/);
  assert.match(chrome, /inert=\{!ctaShown\}/);
  assert.match(chrome, /const pathname = usePathname\(\)/);
  assert.match(chrome, /const visibleConversionAreas = new Set<Element>\(\)/);
  assert.equal(chrome.match(/getBoundingClientRect/g)?.length, 1, "only the menu-open snapshot reads section geometry");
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
  assert.match(footer, /footer-contact-cta/);
});

test("premium interaction layer is wired without heavy dependencies", async () => {
  const [homepage, styles, intro, pointerFx, chrome, caseStudy, rawPackage] = await Promise.all([
    read("../app/agency-home.tsx"),
    read("../app/globals.css"),
    read("../app/components/intro/intro-gate.ts"),
    read("../app/components/pointer-fx.ts"),
    read("../app/site-chrome.tsx"),
    read("../app/work/[slug]/page.tsx"),
    read("../package.json"),
  ]);

  assert.match(homepage, /id="hero-heading"/);
  assert.match(homepage, /className="ruby-ghost-cta" href="#work"/);
  assert.match(homepage, /<HeroWorkWall \/>/);
  assert.doesNotMatch(homepage, /<RubyMotion|data-ruby-depth/);
  assert.doesNotMatch(homepage, /className="ruby-project-cta"[^>]*data-ruby-magnet/);
  assert.doesNotMatch(homepage, /project-ghost-index/);


  assert.match(intro, /sessionStorage/);
  assert.match(intro, /prefers-reduced-motion/);

  assert.match(pointerFx, /pointer: fine/);
  assert.match(pointerFx, /closest\("\[data-tilt\], \[data-magnetic\]"\)/);
  assert.match(pointerFx, /Math\.min\(4, motionTokens\.tilt\.maxDegrees\)/);
  assert.match(pointerFx, /finePointer\.matches && !reducedMotion\.matches/);
  assert.doesNotMatch(pointerFx, /cursor-ring|cursor-dot|style\.translate/);
  assert.match(pointerFx, /visibilitychange/);
  assert.doesNotMatch(styles, /cursor:\s*none/);

  assert.match(chrome, /is-scrolled/);
  assert.match(styles, /\.site-header\.is-scrolled/);

  assert.match(caseStudy, /case-study-meta/);
  assert.match(caseStudy, /01 \/ Client overview/);
  assert.match(caseStudy, /data-cursor="VISIT"/);
  const [serviceIndex, compositions] = await Promise.all([
    read("../app/components/ServiceIndex.tsx"),
    read("../app/compositions.css"),
  ]);
  assert.match(serviceIndex, /services-index-row gr-svc-row/);
  assert.match(compositions, /\.gr-svc-row/);

  const pkg = JSON.parse(rawPackage);
  for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
    assert.doesNotMatch(name, /gsap|framer-motion|locomotive-scroll|lenis/i);
  }
});

test("brand theme uses the ruby studio accent with AA-safe filled controls", async () => {
  const [styles, designTokens, palette] = await Promise.all([
    read("../app/globals.css"),
    read("../opendesign/design-systems/ab-digital/colors_and_type.css"),
    read("../app/styles/ruby-palette.css"),
  ]);

  // Legacy aliases and filled controls must point to the central AA-tested ruby.
  assert.match(styles, /--red: var\(--ruby\)/);
  assert.match(styles, /--brand-red: var\(--ruby\)/);
  assert.match(palette, /--gold: #c9a45c;/i);
  assert.doesNotMatch(styles, /--gold:/);
  assert.doesNotMatch(styles, /#d21736|#d1a64c/);
  assert.match(styles, /box-shadow: inset 0 2px 0 var\(--brand-red\)/);
  assert.match(styles, /\.button-primary[\s\S]*background: var\(--red\)[\s\S]*color: var\(--white\)/);
  assert.match(styles, /\.hero-marquee[\s\S]*background: var\(--red\)[\s\S]*color: var\(--white\)/);
  assert.match(styles, /\.site-nav \.nav-cta[\s\S]*background: var\(--red\)[\s\S]*color: var\(--white\)/);
  assert.equal([...styles.matchAll(/\.service-page \.content-shell\s*\{/g)].length, 1);
  assert.match(styles, /\.mobile-project-cta\s*\{\s*display: none/);
  assert.match(designTokens, /--ab-ink: #050505/);
  assert.match(designTokens, /--ab-gold: #c99732/);
  assert.match(designTokens, /--ab-display:/);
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
  assert.match(layout, /from "next\/font\/google"/);
  assert.match(layout, /variable: "--font-sans"/);
  assert.match(layout, /variable: "--font-display"/);
  assert.match(layout, /variable: "--font-mono"/);
  // Every font variable must sit on <html>: the role tokens are declared on
  // :root, so a variable set lower in the tree would leave them invalid.
  assert.match(layout, /variable: "--font-accent"/);
  assert.match(layout, /<html[^>]*className=\{`\$\{sansFont\.variable\} \$\{displayFont\.variable\} \$\{accentFont\.variable\} \$\{monoFont\.variable\}`\}/);
  assert.match(styles, /--sans: var\(--font-sans\),/);
  assert.match(styles, /--display: var\(--font-display\),/);
  assert.match(styles, /--mono: var\(--font-mono\),/);
  // next/font serves files same-origin, which the CSP must continue to allow.
  assert.match(nextConfig, /"font-src 'self'/);
});

test("portfolio screenshots keep their left-aligned headlines in frame", async () => {
  const styles = await read("../app/globals.css");
  assert.doesNotMatch(styles, /object-position: top center/);
  assert.match(styles, /scale: 1\.1;\s*transform-origin: left center;/);
  assert.match(styles, /\.showcase-slides \{\s*position: relative;\s*aspect-ratio: 1\.456 \/ 1;/);
  assert.match(styles, /\.case-study-hero-image \{\s*position: relative;\s*aspect-ratio: 1\.456 \/ 1;/);
});

test("service heroes carry decorative real project evidence", async () => {
  const [servicePage, servicesIndex] = await Promise.all([
    read("../app/services/[slug]/page.tsx"),
    read("../app/services/page.tsx"),
  ]);
  for (const source of [servicePage, servicesIndex]) {
    assert.match(source, /className="service-hero-copy"/);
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

test("reduced motion removes the headline rise and intro entirely", async () => {
  const [intro, styles] = await Promise.all([
    read("../app/components/intro/intro-gate.ts"),
    read("../app/globals.css"),
  ]);
  assert.match(intro, /prefers-reduced-motion: reduce\)"\)\.matches\)return/);
  assert.match(styles, /\[data-reveal\], \.hero \[data-reveal\],\s*\.hero-title \.mask-line > span \{\s*opacity: 1 !important;\s*transform: none !important;\s*animation: none !important;/);
});

test("phones never initialise WebGL and 3D waits for idle", async () => {
  const experience = await read("../app/components/Hero3DExperience.tsx");
  assert.match(experience, /matchMedia\("\(max-width: 720px\)"\)/);
  assert.match(experience, /mobileQuery\.matches \|\| coarseQuery\.matches \|\| connection\?\.saveData/);
  assert.match(experience, /matchMedia\("\(pointer: coarse\)"\)/);
  assert.match(experience, /requestIdleCallback/);
  assert.match(experience, /dynamic\(/);
});

test("production builds do not reuse a Turbopack filesystem cache", async () => {
  // A restored build cache once deployed new HTML with a stale stylesheet.
  const nextConfig = await read("../next.config.ts");
  assert.match(nextConfig, /turbopackFileSystemCacheForBuild: false/);
});

test("below-fold homepage sections skip offscreen layout with sized placeholders", async () => {
  const styles = await read("../app/globals.css");
  const start = styles.indexOf("Offscreen rendering");
  const block = start < 0 ? null
    : [styles.slice(start, styles.indexOf("}", styles.indexOf("content-visibility: auto;", start)) + 1)];
  assert.ok(block, "content-visibility rule for below-fold sections");
  assert.match(block[0], /contain-intrinsic-block-size: auto var\(--cv-size/);
  // The hero is the first viewport and must always render immediately.
  assert.doesNotMatch(block[0], /\.hero\b/);
  for (const section of ["services-section", "work-section", "contact-section"]) {
    assert.match(styles, new RegExp(String.raw`\.${section} \{ --cv-size: \d+px; \}`));
  }
  // Every breakpoint tier provides its own measured sizes.
  assert.equal((styles.match(/\.work-section \{ --cv-size: \d+px; \}/g) ?? []).length, 4);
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

test("display and mono fonts load only the weights and styles they render", async () => {
  const layout = await read("../app/layout.tsx");
  const display = layout.match(/Bricolage_Grotesque\(\{[\s\S]*?\}\)/)?.[0];
  assert.ok(display, "Bricolage Grotesque display font");
  // Headlines use several weights, so one variable file (with its optical-size axis)
  // replaces static weights; the hero h1 (LCP) uses it, so it stays preloaded.
  assert.doesNotMatch(display, /weight:/);
  assert.match(display, /axes: \["opsz"\]/);
  assert.doesNotMatch(display, /preload: false/);
  // The accent serif renders only italic <em> phrases: one weight, one style.
  const accent = layout.match(/Instrument_Serif\(\{[\s\S]*?\}\)/)?.[0];
  assert.ok(accent, "Instrument Serif accent font");
  assert.match(accent, /weight: "400"/);
  assert.match(accent, /style: \["italic"\]/);
  assert.doesNotMatch(layout, /Bodoni_Moda/);

  const mono = layout.match(/IBM_Plex_Mono\(\{[\s\S]*?\}\)/)?.[0];
  assert.ok(mono, "IBM Plex Mono label font");
  assert.match(mono, /weight: \["400", "500"\]/);
  assert.match(mono, /preload: false/);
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

test("studio design system: grotesque headlines, italic serif accents, grotesk body and The Cut", async () => {
  const [layout, studio, layer] = await Promise.all([
    read("../app/layout.tsx"),
    read("../app/studio.css"),
    read("../app/gilt-ruby.css"),
  ]);

  assert.match(layout, /Bricolage_Grotesque\(/);
  assert.match(layout, /Instrument_Serif\(/);
  assert.match(layout, /Schibsted_Grotesk\(/);
  assert.match(layout, /variable: "--font-display"/);
  assert.match(layout, /import "\.\/gilt-ruby\.css";/);
  assert.ok(layout.indexOf('import "./gilt-ruby.css"') > layout.indexOf('import "./editorial.css"'), "gilt-ruby.css must load last");
  assert.doesNotMatch(studio, /\.cinematic-home h1, \.cinematic-home h2[^{]*\{[^}]*var\(--sans\)/);

  assert.match(layer, /--clip-cut-sm: polygon\(/);
  assert.match(layer, /\.button-primary,[\s\S]*?clip-path: var\(--clip-cut-sm\)/);
  // Clipped controls must not hide their keyboard focus ring.
  assert.match(layer, /\.button-primary:focus-visible,[\s\S]*?\.mobile-project-cta:focus-visible\s*\{\s*clip-path: none;/);
});

test("second-pass compositions: real pages, varied portfolio and case-study systems", async () => {
  const [sitemap, chrome, about, contact, workBody, caseStudy, compositions, home] = await Promise.all([
    read("../app/sitemap.ts"),
    read("../app/site-chrome.tsx"),
    read("../app/about/page.tsx"),
    read("../app/contact/page.tsx"),
    read("../app/components/WorkIndexBody.tsx"),
    read("../app/work/[slug]/page.tsx"),
    read("../app/compositions.css"),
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

  // Homepage services and enquiry destinations derive from the canonical registry.
  // Coverage of every service is asserted by "homepage service pillars cover every service page exactly once".
  assert.match(home, /serviceDisciplines\.map\(/);
  assert.match(home, /findService\(slug\)/);
  assert.match(home, /className="ruby-service-row" href=\{\x60\/services\/\$\{service\.slug\}\x60\}/);

  // Scroll-linked motion is opt-in and switched off for reduced motion.
  assert.match(compositions, /@media \(prefers-reduced-motion: no-preference\)[\s\S]*?animation-timeline: view\(\)/);
  assert.match(compositions, /@media \(prefers-reduced-motion: reduce\)/);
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
