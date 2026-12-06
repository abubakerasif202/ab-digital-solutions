# Local SEO, conversion and performance upgrade — completion report

6 December 2026. Branch `feat/local-seo-conversion-alignment`. Base `0acbdea` (production `main`), code commit `a579218`; documentation follows in the next commit. Nothing is merged or deployed.

## Audit findings, checked

| Finding in the brief | What was verified |
|---|---|
| Inconsistent pricing and budget ranges | Confirmed: e-commerce was "$3,500" in two places and "$4,000+" on the form; the homepage said "Professional" websites from $500 where other pages said "Basic small business". Fixed. |
| Homepage shows 20 projects, About shows 19 | **Not reproduced.** Production showed 20 on `/`, `/about` and `/work`; all counters already use the registry. Added a test for the one hard-coded number, in `public/llms.txt`. |
| Missing Western Sydney coverage | Partly confirmed: Parramatta and Penrith pages existed but named few of the suburbs. |
| Missing profile campaign attribution | Confirmed: no campaign reached enquiries, and the approved-campaign list was empty. |
| Rating, reviews, impressions, clicks | Not verified; not published on the site. |

## Changes

- **Pricing:** `app/pricing.ts` holds the starter price. Budget ranges are now Under $1,000, $1,000–$2,000, $2,000–$4,000, $4,000–$8,000, $8,000+ and "Not sure — discuss my project", labelled as project budgets. Older values are still accepted. The e-commerce floor is $3,500 (your decision).
- **Attribution:** `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` and the landing page are kept for the browser tab and added to the enquiry email. Not stored or sent under Do Not Track or Global Privacy Control. Values with addresses, links or long digit runs are dropped. Analytics only gains the approved names `gbp` and `gbp-booking`. Privacy page updated.
- **Titles:** home, contact and Parramatta use the titles from the brief.
- **Western Sydney:** all listed areas on the Parramatta page with a section for local business types; a smaller addition on Penrith. No suburb pages, offices or client claims.
- **Structured data:** landing and contact pages are linked to the website entity; Western Sydney added to the organisation's service areas. No review markup or street address.
- **Links:** Parramatta and Penrith now link to related services; a test checks literal internal links.

## Not changed, and why

- **Fonts:** the brief names Bodoni Moda, but the live site uses Bricolage Grotesque and the choice is recorded as your open decision.
- **Consent banner and GA4:** neither exists; none was added.
- **Performance work:** no performance code changed. Home mobile LCP is about 5.1 s in the lab, above the 2.5 s target, and is the main open item.
- **Sticky mobile CTA, WhatsApp, call and email links, form states, spam protection:** reviewed through existing specs; no defect found that justified a change.
- **3D Studio:** untouched.

## Modified files

Run `git diff --stat 0acbdea a579218` for the exact list (27 files): the enquiry route and form, `contact-options.ts`, `pricing.ts`, `enquiry-attribution.ts`, `AttributionCapture.tsx`, `analytics-labels.ts`, layout, home, contact and privacy pages, service and landing data and view, two documents, and tests.

## Evidence

Tests, performance before and after, Studio notes and screenshots: `LOCAL_SEO_REGRESSION_TEST_REPORT.md` and `docs/screenshots/local-seo/`. Profile and Search Console work: `GOOGLE_BUSINESS_PROFILE_ACTION_PLAN.md`.

## Open items (owner)

1. What the $500 basic website includes, maintenance pricing and GST wording (`docs/commercial-pricing-review.md` D2, D4, D6).
2. Headline font decision.
3. Whether you meet Parramatta and Penrith clients in person, and any genuine local work to show.
4. The homepage and `/services/web-design-sydney` now both target "web design Sydney". Search Console showed the service page at position 90 for it; compare after 4 weeks.
5. `http://abwebstudio.com.au` redirects to `https://abwebstudio.com.au` before `www` (two hops). A hosting setting, not changed.
6. Google review link or profile URL, if you want it on the site.

## Release, rollback and readiness

- Preview: Vercel builds one for the pull request. Enquiry submission is intentionally disabled on previews.
- Before merging: check the preview in Safari over HTTPS (not testable locally) and read the new privacy wording.
- After merging: send one genuine test enquiry from a tagged link to your own address and confirm the email.
- Rollback: promote the previous production deployment (built from `0acbdea`) in Vercel, or revert the merge commit. No data or schema changes. A tab opened on the new form could then send a new budget value the old code rejects; refreshing fixes it.
- **Readiness:** ready for review and preview. Not yet verified for production: Safari over HTTPS, real devices and real email delivery.

Pull request: see the branch on GitHub; the link is added to the pull request itself.
