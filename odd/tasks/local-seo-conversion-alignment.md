# Local SEO, conversion and attribution alignment

Branch `feat/local-seo-conversion-alignment` from `origin/main` 0acbdea. Delivery: single pull request, never merged or deployed by the agent. Runner: Node 22, `npm run verify`, Playwright.

## Specs

- S1 Budget options, one shared config: "Under $1,000", "$1,000–$2,000", "$2,000–$4,000", "$4,000–$8,000", "$8,000+", "Not sure — discuss my project". Values sent by older forms stay accepted. "Preserve the advertised starting price of $500". "Do not invent commercial terms or service inclusions."
- S2 Pricing wording stays consistent; starter websites are distinguished from custom work.
- S3 Portfolio totals come from the registry; add regression tests.
- S4 Western Sydney: strengthen the Parramatta (and Penrith) pages with "Guildford, Greystanes, Parramatta, Merrylands, Granville, Wentworthville, South Wentworthville, Pemulwuy, Auburn, Silverwater, Blacktown, Penrith, Liverpool, Bankstown, Castle Hill, Norwest" and relevant business types. No suburb pages, no invented offices or clients.
- S5 Titles: `Web Design Sydney & Custom Business Software | AB Web Studio`, `Web Design Parramatta & Western Sydney | AB Web Studio`, `Start Your Website or Software Project | AB Web Studio Sydney`.
- S6 Structured data: consistent entity `@id`s, matches visible content, no review markup, no street address.
- S7 Attribution: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, landing page; sanitised and limited; in enquiry notification; enquiry works without it; no PII to analytics; DNT/GPC respected. Campaigns `gbp` and `gbp-booking`.
- S8 Internal links between existing pages; no links to missing routes.
- S9 `/studio` stays 100% immersive 3D (no diff under `app/studio/`).
- S10 Gilt & Ruby design and current fonts preserved (brief names Bodoni Moda; main uses Bricolage Grotesque, an open owner decision, so unchanged).
- S11 Documents: `LOCAL_SEO_CONVERSION_COMPLETION_REPORT.md`, `GOOGLE_BUSINESS_PROFILE_ACTION_PLAN.md`, `LOCAL_SEO_REGRESSION_TEST_REPORT.md`.

## Tasks

- T1 (S1, S2) budget and pricing config — inline — done
- T2 (S7) enquiry attribution — inline — done
- T3 (S4, S5, S6, S8) metadata, local content, schema, links — inline — done
- T4 (S3) count regression tests — inline — done
- T5 (S9, S10) verification, screenshots, Lighthouse, independent review — done (a579218)
- T6 (S11) reports and pull request — done (pull request 89)

## Log

- L1 (2026-12-06) Owner brief "AB Web Studio — Local SEO, Conversion & Performance Upgrade": implement, test, document and prepare a pull request; do not merge, deploy, change DNS, ads or Google listings.
- Evidence: live production shows 20 projects on `/`, `/about`, `/work`; the reported 19/20 mismatch is not reproduced (all UI counters use `projects.length`; only `public/llms.txt` hardcodes the number).
- Evidence: production homepage title is "Website Design & Development Sydney | AB Web Studio".
- Evidence: GSC 90 days: "web design sydney" ranks on `/services/web-design-sydney` (position 90); no "greystanes" query rows.
- L2 (2026-12-06) Owner answered the e-commerce floor question: "$3,500 (Recommended)".
- T1-T4 implemented test-first (RED: missing modules); `npm run verify` 453/453 before the L2 edit.
- T1-T4 commit a579218. Native assess: medium, under budget, no review due. Evidence in LOCAL_SEO_REGRESSION_TEST_REPORT.md.
- Pull request https://github.com/abubakerasif202/ab-digital-solutions/pull/89 open; not merged, not deployed to production.
