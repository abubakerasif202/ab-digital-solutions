# The Sydney Folio — redesign handover

Branch: `redesign/sydney-folio`, based on `d5b0750`. The owner approved The Sydney Folio as the permanent design system and authorised commits, a push and a PR to `main`, but no merge or production deployment.

## What was inspected

| Area | Source |
| --- | --- |
| Runtime | Next.js 16 App Router, React 19, Tailwind 4 and the existing Vercel integration. Node 22 with `npm ci`. |
| Public routes | Home, About, Contact, Services and its detail/landing routes, Work and its case studies, the Virtual Studio, the pricing guide, Privacy, and the not-found page. The Open Design review route is isolated and non-indexable. |
| Data and SEO | `app/site-config.ts`, `app/project-data.ts`, `app/services/`, `app/pricing.ts`, `app/contact-options.ts`, `app/sitemap.ts`, `app/robots.ts`, and `public/llms.txt`. |
| Assets | Supplied AB monogram and social artwork, Sydney Harbour images, founder portrait, authentic project captures, and versioned 3D Studio assets. |
| Forms and environment | Both enquiry views use `ContactForm` and `/api/contact`. `RESEND_API_KEY` is needed for live delivery; Upstash shared rate limiting and ClickHouse measurement are optional. Variable names and other delivery settings are documented in `.env.example`. |

## Direction and implementation

The redesign uses Instrument Serif roman and italic with Schibsted Grotesk, tide ink (`#141D1A`), warm paper (`#F3EDE2`) and copper (`#D8A27D` on ink, `#805039` on paper). This is the distinct Folio direction for this brief, not a restoration of the rejected Harbour After Dark concept.

- `app/globals.css`, `app/motion.css`, `app/styles/folio-*.css`, `app/site-chrome.tsx` and `app/site-footer.tsx` define the shared type, grid, interaction and responsive chrome. The homepage and section components use the permanent links, pricing, seven featured projects and founder content.
- `app/components/folio/` provides a first-paint, responsive harbour picture. The one-plane effect is optional and delayed, with a static picture on compact/coarse, data-saving, reduced-motion or unsupported graphics configurations. The Studio’s scene assets are not fetched by the marketing entry.
- The Work, Services, About, Contact, guide, privacy and 404 templates were restyled. Existing project/service slugs, external destination classifications, form contracts, service defaults and canonical URLs are retained.
- `app/studio/studio.module.css`, `app/studio/page.tsx` and the entrance copy in `StudioExperience.tsx` align the immersive experience and the accessible directory with the Folio. The renderer, scene graph, state machine, adaptive quality, audio and versioned assets were not replaced.
- `app/fonts/` adds the licensed local faces; `app/folio.ts` and `app/folio-social-image.tsx` theme the metadata and share-card renderers. The old `app/og-palette.ts` reader was removed. No approved assets or production routes were removed.
- Visual assertions in the Node and Playwright suites, plus `scripts/studio-rebuild-qa.mjs`, were updated for the new presentation. Form delivery remains intercepted in browser tests.

## Verification

- **Passed:** `npm ci` on Node 22, `NODE_ENV=production npm run build` (lint, route type generation, TypeScript, 462 Node tests and 48/48 prerendered outputs), and `npm audit --omit=dev --audit-level=high` (zero vulnerabilities). The first build inherited a development `NODE_ENV`; the production build sets it explicitly.
- **Passed:** The final Chromium route sweep checked 39 public routes at 320, 360, 390, 430, 768, 1024, 1440 and 1920 px: 371/371 assertions, including 20 axe audits. No unexpected console errors, runtime exceptions, failed images or unexpected HTTP errors were observed. This run is recorded in `/tmp/ab-folio-route-qa-final/report.json`, next to the fold screenshots.
- **Passed:** Local production HTTP checks covered redirects, the 404, robots, sitemap, manifest, Open Graph images and preview `noindex`.
- **Passed across runs:** All 171 distinct Chromium Playwright tests. The full run recorded 167 passes, three failures and one environment-gated skip. Focused reruns passed the corrected sticky-menu pointer test, Studio enquiry confirmation test and desktop gallery wheel hand-off. The preview gate passed separately on a local `VERCEL_ENV=production` server. The corrections exercise the same build and preserve the original behaviours being checked. Combined evidence: `/tmp/ab-folio-playwright/combined-results.json`.
- **Passed for PR preparation:** A fresh `npm ci`, production build (462/462 Node tests, 48/48 prerendered outputs) and production dependency audit (zero vulnerabilities). The [responsive screenshots](../../qa/sydney-folio/) show the homepage and Studio entrance at 390 and 1440 px in Chromium with reduced motion. Both routes returned HTTP 200, displayed their headings, and had no horizontal overflow or runtime errors at those widths.

## Release boundaries

Local QA is not production verification. The Chromium Studio tests use software-rendered WebGL; review the entrance, controls and rendering on a physical mobile device and GPU-capable desktop before release. No field Core Web Vitals, real provider delivery or live analytics storage were verified. No new credentials, photos or logos are required for the redesign. The shared, permanent rules are in [AGENTS.md](../../AGENTS.md) and [the project requirements](../../docs/project-requirements.md#2-design-system-the-sydney-folio). Obtain separate approval before any merge or production deployment.
