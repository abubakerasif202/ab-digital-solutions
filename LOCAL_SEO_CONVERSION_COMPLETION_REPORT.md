# Local SEO, conversion and performance upgrade — completion report

6 December 2026. Branch `feat/local-seo-conversion-alignment`. Base `0acbdea` (production `main`), final candidate `7e136a9`. See the release section; the merge and deploy status is in the pull request.

## Audit findings, checked

| Finding in the brief | What was verified |
|---|---|
| Inconsistent pricing and budget ranges | Confirmed: e-commerce was "$3,500" in two places and "$4,000+" on the form; the homepage said "Professional" websites from $500 where other pages said "Basic small business". Fixed. |
| Homepage shows 20 projects, About shows 19 | **Not reproduced.** Production showed 20 on `/`, `/about` and `/work`; all counters already use the registry. Added a test for the one hard-coded number, in `public/llms.txt`. |
| Missing Western Sydney coverage | Partly confirmed: Parramatta and Penrith pages existed but named few of the suburbs. |
| Missing profile campaign attribution | Confirmed: no campaign reached enquiries, and the approved-campaign list was empty. |
| Emerging visibility for "greystanes web design" | **Not seen in Search Console:** no Greystanes query rows in 90 days (to 5 December). The local query that does appear is Merrylands: homepage at about position 1, 141 impressions across two queries. The audit figure may come from the Business Profile, which was not checked. |
| Rating, reviews, impressions, clicks | Not verified; not published on the site. |

## Changes

- **Pricing:** the homepage says "Professional websites from $500 AUD" with the line "Starter websites for small businesses, with tailored solutions for custom websites, e-commerce and advanced business systems." Other pages still say "Basic small business websites" and were not changed. `app/pricing.ts` holds the starter price. Budget ranges are now Under $1,000, $1,000–$2,000, $2,000–$4,000, $4,000–$8,000, $8,000+ and "Not sure — discuss my project", labelled as project budgets. Older values are still accepted. The e-commerce floor is $3,500 (your decision).
- **Attribution:** `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` and the landing page are kept for the browser tab and added to the enquiry email. Not stored or sent under Do Not Track or Global Privacy Control. Values with addresses, links or long digit runs are dropped. Analytics only gains the approved names `gbp` and `gbp-booking`. Privacy page updated.
- **Titles:** contact and Parramatta use the titles from the brief; the home title was changed again after you asked for "Web Design & Development Sydney".

| Page | Production before | First proposal | Final |
|---|---|---|---|
| `/` | Website Design & Development Sydney \| AB Web Studio | Web Design Sydney & Custom Business Software \| AB Web Studio | Web Design & Development Sydney \| AB Web Studio |

Search Console (7 Sep–5 Dec 2026): "website development" on `/` had 81 impressions on only two days (44 on 17 Oct, 37 on 17 Nov), position 1, 0 clicks, desktop, Australia, so it is not an established ranking. No query returned both `/` and `/services/web-design-sydney`, so no cannibalisation was observed. The service page sits at positions 50–90 for "web design sydney" terms.
- **Western Sydney:** all listed areas on the Parramatta page with a section for local business types; a smaller addition on Penrith. No suburb pages, offices or client claims.
- **Structured data:** landing and contact pages are linked to the website entity; Western Sydney added to the organisation's service areas. No review markup or street address.
- **Links:** Parramatta and Penrith now link to related services; a test checks literal internal links.

## Not changed, and why

- **Fonts:** unchanged. The site loads Schibsted Grotesk, Bricolage Grotesque, IBM Plex Mono and Instrument Serif; Bodoni Moda was not added because an earlier brief named it, and the Gilt & Ruby design is preserved.
- **Consent banner and GA4:** neither exists; none was added.
- **Performance work:** no performance code changed. Home mobile LCP is about 5.1 s in the lab, above the 2.5 s target. Phase 3 is planned in `PHASE_3_MOBILE_PERFORMANCE_PLAN.md` (the hero background image is the measured LCP element; the delay is rendering, not download).
- **Hero contrast:** the work-wall captions now use `rgb(244, 241, 234)` (was 2.61:1; Lighthouse accessibility on home desktop 97 → 100 in three runs), with no visible change to the hero.
- **Sticky mobile CTA, WhatsApp, call and email links, form states, spam protection:** reviewed through existing specs; no defect found that justified a change.
- **3D Studio:** untouched.

## Modified files

Code commit `a579218` (M modified, A added):

```text
M	app/agency-home.tsx
M	app/api/contact/route.ts
A	app/components/AttributionCapture.tsx
M	app/components/ContactForm.tsx
M	app/contact-options.ts
M	app/contact/page.tsx
M	app/layout.tsx
M	app/lib/analytics-labels.ts
A	app/lib/enquiry-attribution.ts
M	app/page.tsx
A	app/pricing.ts
M	app/privacy/page.tsx
M	app/services/LandingPageView.tsx
M	app/services/landing-data.ts
M	app/services/service-data.ts
M	docs/commercial-pricing-review.md
M	docs/production-growth-phase-2.md
M	tests/contact-route.test.mjs
M	tests/e2e/analytics-events.spec.mjs
A	tests/e2e/attribution.spec.mjs
M	tests/e2e/enquiry-offer.spec.mjs
M	tests/e2e/homepage-engineering.spec.mjs
M	tests/e2e/premium-homepage.spec.mjs
M	tests/e2e/production-contracts.spec.mjs
M	tests/landing-pages.test.mjs
A	tests/local-seo-alignment.test.mjs
M	tests/production-contracts.test.mjs
```

## Evidence

Tests, performance before and after, Studio notes and screenshots: `LOCAL_SEO_REGRESSION_TEST_REPORT.md` and `docs/screenshots/local-seo/`. Profile and Search Console work: `GOOGLE_BUSINESS_PROFILE_ACTION_PLAN.md`.

## Open items (owner)

1. What the $500 basic website includes, maintenance pricing and GST wording (`docs/commercial-pricing-review.md` D2, D4, D6).
2. (Resolved) Fonts stay as they are.
3. Whether you meet Parramatta and Penrith clients in person, and any genuine local work to show.
4. The homepage and `/services/web-design-sydney` now both target "web design Sydney". Search Console showed the service page at position 90 for it. The homepage also showed at position 1 for "website development" (81 impressions), and the final title keeps "Development". Compare both after 4 weeks.
5. `http://abwebstudio.com.au` redirects to `https://abwebstudio.com.au` before `www` (two hops). A hosting setting, not changed.
6. Google review link or profile URL, if you want it on the site.

## Release, rollback and readiness

- Preview: Vercel builds one for the pull request. Enquiry submission is intentionally disabled on previews.
- Pre-merge checks: see `LOCAL_SEO_REGRESSION_TEST_REPORT.md`. The Vercel preview is behind Vercel login, so it was verified through the local HTTPS build; production is checked after the merge.
- After merging: send one genuine test enquiry from a tagged link to your own address and confirm the email.
- Rollback: promote the previous production deployment (built from `0acbdea`) in Vercel, or revert the merge commit. No data or schema changes. A tab opened on the new form could then send a new budget value the old code rejects; refreshing fixes it.
- **Readiness:** merge and deploy were authorised by the owner. Production verification follows the merge and is reported in the pull request. Not verified: real Safari and real devices, real email delivery, INP.

Pull request: https://github.com/abubakerasif202/ab-digital-solutions/pull/89

Preview for `7e136a9`: https://ab-digital-solutions-h2eentbja-abubakerasif202s-projects.vercel.app (Vercel sign-in required; build READY from commit `7e136a9`, not browser-tested by the agent). GitHub `verify` and Vercel checks passed on `7e136a9`.
