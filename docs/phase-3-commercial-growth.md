# Commercial growth — Phase 3 report (4 December 2026)

Branch `feat/commercial-growth-phase-3` from `origin/main` e22ec6d (the deployed Phase 2). **Not merged or deployed.** Prices, campaigns, client contact and business listings are unchanged and wait for owner decisions (§12).

## 1. Summary

| Area | Outcome |
|---|---|
| Phase 2 closure | Post-deployment Lighthouse recovered and compared (110/110 valid runs); no confirmed regression; mobile `/work` LCP 3.31 s → 1.21 s confirmed in production. Responsive QA 200/200. Headed GPU run recorded. All in `docs/production-growth-phase-2.md` §18 |
| Test-traffic safety | The Phase 2 baseline received 375 HTTP 204 responses from the production analytics endpoint (records kept; the 01:18–01:46 UTC window is excluded from all 12 reporting queries, pinned by a test). The Playwright config now refuses the production host by default |
| Conversion | Case-study quote buttons open the enquiry form with the related service already selected (T7), RED proven against production, GREEN locally |
| Layout | `/work` sector rail aligned with the content column (3502098), with phone-width scrolling and the gold edge cue pinned by a test |
| Tests | Four pre-existing browser failures fixed without removing assertions (f6a707f) |
| Research and plans | Competitor analysis (10 agencies), pricing reconciliation and central-config proposal, campaign strategy, lead measurement plan, testimonial kit, Studio GPU backlog |

## 2. Recovered benchmark results (laboratory, not field data)

Session evidence (raw Lighthouse reports, Search Console exports, GPU and competitor captures were produced in this session and are not stored in the repository). Full table in `docs/production-growth-phase-2.md` §18. Lighthouse 13.7.0, headless Chrome 158, simulated throttling, 11 routes × mobile/desktop × 5 runs, medians, failed navigations excluded (none after deployment; 3 `NO_NAVSTART` excluded from the baseline).

- **Performance:** desktop 100 on every route before and after. Mobile 98–100 on every route after deployment except `/` (94 in the post-deploy batch; 99 on a confirmation re-run).
- **Accessibility / Best Practices / SEO:** 100 everywhere, except desktop `/` accessibility 97 (decorative work-wall captions; WCAG-exempt, unchanged).
- **LCP:** mobile 1.06–2.00 s, desktop 0.29–0.48 s. Mobile `/work` improved from 3.31 s to 1.21 s.
- **CLS:** ≤ 0.021 on every route (mobile `/work/hf-removals-adelaide` 0.099 → 0.000; not attributed to a change).
- **TBT:** desktop 0 ms; mobile 50–181 ms. Mobile `/` read 181 ms in the post-deploy batch (runs 126–646 ms) and **94 ms** on the 5-run confirmation (05:19–05:20 UTC), against a baseline median of 55 ms (the baseline's own re-run ranged 76–206 ms). Host noise, not a code regression: JavaScript +1.4 KB, and the slowest run's main-thread time was layout and unattributable work.
- **TTFB (server response):** 7–8 ms median on every route.
- **Field Core Web Vitals:** not available. The CrUX lookup is locked on the connector's plan; no field claim is made.

## 3. Completed implementation

| Commit | Change | Proof |
|---|---|---|
| f6a707f | Stale browser fixtures fixed: OpenDesign forms select the required service; footer expectation derived from the registries; Studio landscape test batches 63 measurements into one call | Assertions kept or strengthened (diff reviewed line by line) |
| 3502098 | `/work` sector rail keeps the container's auto inline margins | Browser test at 1440 and 2560 px (RED → GREEN), plus a 390 px test pinning horizontal scroll and the edge gradient |
| _(this PR)_ | Case-study quote buttons → `/contact?service=<related service slug>` (`app/work/[slug]/page.tsx`) | See §4 |
| _(this PR)_ | `playwright.config.mjs` refuses `QA_BASE_URL` on abwebstudio.com.au unless `QA_ALLOW_PRODUCTION=1` | `tests/playwright-config.test.mjs` RED (1 fail on the old config) → GREEN |

## 4. Conversion improvement: case-study enquiry buttons

- **Before:** both "Get a Website Quote" buttons on every case study linked to bare `/contact`, although each case study already names a related service.
- **After:** they link to `serviceContactHref(relatedService)`, i.e. `/contact?service=<canonical service slug>`. The related service is the service that cites the project as proof, otherwise `web-design-sydney` (or `custom-software-business-systems` for software projects). Every service slug is a key in `contactServiceKeys` (pinned by `tests/production-contracts.test.mjs`); if no service were found, the link falls back to `/contact`.
- **RED:** the two new browser tests run against production (the previous implementation; analytics and contact blocked before navigation) failed on the href assertion (`Received: "/contact"`) for both `247-inventory-system` (cited as proof) and `mrk-removals-adelaide` (fallback service).
- **GREEN (local `next start`):** both pass. They verify the href on both buttons; navigation by mouse at 1440 px and by keyboard (Enter) at 390 px; exactly one preselected service; exactly one `cta_click` with label `project_cta` from the case-study path; one `/contact` page view with no query; no `form_start` from preselection; no `service=` anywhere in analytics payloads; the form stays editable (another service can be added and "Not sure yet" clears the preselection).
- **Analytics:** unchanged. `linkLabel` matches on pathname, so the new links keep `project_cta`; the server stores only registered paths without query strings.

## 5. Commercial SEO

**Property:** URL-prefix `https://www.abwebstudio.com.au/` only (passed explicitly). No other property was queried. Window: 5 Sep – 3 Dec 2026. **No post-deployment ranking evidence exists yet** (Search Console lags 2–3 days and the Phase 2 changes went live on 4 December), so no ranking gain is claimed.

Date-level findings (query × date, 300-row limit reached, ordered by impressions):

| Query group | Evidence | Reading |
|---|---|---|
| "website development" (81 impressions) and "local web design services near me" (33), position 1, 0 clicks | Impressions on **only two dates**, 2026-10-17 and 2026-11-17 | Repeated monthly check, not organic demand. Not an opportunity |
| "web design merrylands" (78), "website design merrylands" (69), position 1.0–1.1, 0 clicks | About 2 a day across 30+ days | Steady but tiny. The site's own pages mention Merrylands only in the Parramatta page's nearby-areas list, so the cause of the homepage ranking is not established (hypothesis: the Business Profile or searcher location). Zero clicks at position 1 is consistent with a map pack taking the click; check the live results page before any change |
| Maintenance and support: "web maintenance and support" 127 impressions (position 44.1), "website support services" 97 (63.2), "web support and maintenance" 85 (64.5), plus smaller variants; 0 clicks | Spread over many days; "website maintenance sydney" (16 impressions) appears only 1–3 Dec, at position 21.6 | Genuine demand, ranking on pages 3–8. Biggest non-brand opportunity |
| Web design Sydney, e-commerce, custom software | Positions 50–95 | Unchanged from Phase 2 §7; needs authority, not more pages |

### Keyword-to-page map (extends Phase 2 §7; no new pages)

| Intent | Page | Action |
|---|---|---|
| Website maintenance / support (Sydney) | `/services/website-maintenance` | Highest priority: publish a starting price (owner, D4), title and intro around "website maintenance and support Sydney", link the three proof case studies prominently |
| Web design Sydney / small business website | `/services/web-design-sydney`, `/services/small-business-website-design` | Keep; clarify $500 inclusions (D2) |
| Web design Parramatta / Penrith / Western Sydney | Location pages | Wait for impressions (pages are 1 day old) |
| Tradies, removalists, transport | `/services/web-design-for-tradies` | Keep; target of `tradie-websites` and `removalist-web` |
| E-commerce | `/services/ecommerce-website-development` | Resolve the price conflict (D1) before any copy work |
| Automation / custom software | `/services/custom-software-business-systems` | Competitor gap (only 2 of 10 publish a price); strengthen links from case studies |
| Merrylands | Homepage (as today) | No Merrylands page: the results page already has 7+ agency suburb pages (doorway risk) |
| Website cost | `/guides/website-cost-australia` | Link from every price FAQ answer |

### Internal-linking strategy

1. **Case study → service → enquiry** is now complete: each case study links to its related service and opens the enquiry form with that service selected.
2. **Service → case study:** each service already lists three proof projects. Add the maintenance proof projects (`247-truck-tyre-services`, `aftab-sons-transport`, `fresh-stop`) higher on the maintenance page.
3. **Price answers → cost guide:** link `/guides/website-cost-australia` from each service FAQ that states a price, so one page owns "how much does a website cost".
4. **Case studies receive 4–11 internal links** (Phase 2 crawl). Link the strongest client-brand pages (MRK, HF, ZQ) from the tradies page, which already cites HF.
5. **No footer keyword links** and no reciprocal client-site anchors beyond the existing "AB Web Studio" credit.

### 30 / 60 / 90 days (from 4 December 2026)

| Window | Action | Measure |
|---|---|---|
| By 3 Jan 2027 | Owner decisions D1–D4; apply the pricing changes in one commit; request indexing of the maintenance and e-commerce pages after their copy changes | Maintenance page baseline: 680 impressions, 0 clicks, position 54.8 |
| By 2 Feb 2027 | Maintenance page rewrite with a published price; internal links from §5; first testimonials published with consent | Impressions and clicks for maintenance queries; enquiry-CTA clicks on case studies (query 9) |
| By 4 Mar 2027 | Review the five landing pages' first 90 days of impressions; consolidate any with none; decide on paid tests per the campaign plan | Per-page impressions; landing views per approved campaign (query 11) |

## 6. Competitor findings (`docs/competitor-analysis-2026-12.md`)

10 agencies (3 physically in Western Sydney), observed 4 December 2026 with source URLs. The entry tier is crowded at about $495–$660 for 1–5 pages, and those competitors list page counts and inclusions. 6 of 10 publish a monthly care price; only 2 publish an automation or software price; none offers WhatsApp; 4 show ratings. Opportunities: concrete $500 inclusions, a published maintenance price, leading with automation, verifiable proof, and keeping WhatsApp visible. Not recommended: Merrylands suburb pages or results guarantees.

## 7. Pricing decisions required (`docs/commercial-pricing-review.md`)

- **D1** e-commerce floor: $3,500 (recommended, already in two of three references) vs $4,000.
- **D2** what the $500 basic website includes (owner supplies).
- **D3** homepage "Professional websites from $500" → "Basic small business websites from $500" (recommended).
- **D4** maintenance and hosting starting prices (owner supplies).
- **D5** keep prices out of structured data until D1–D4 are settled.
- **D6** state whether prices include GST (no page mentions GST today).
- Proposal: a single `app/pricing.ts` with a test that fails on any untracked price figure, after the decisions.

## 8. Analytics reporting readiness (`docs/lead-measurement-plan.md`)

Ready, read-only: queries 1–12 in `docs/analytics-queries.sql` cover daily page views, form starts, delivered enquiries, phone, WhatsApp and email clicks, service-CTA clicks by page group, portfolio interactions, Studio entries and approved-campaign landings, all twelve excluding the known test window (a window-wide exclusion also drops any genuine visits in those 29 minutes). All figures are event counts: not visitors, sessions or qualified leads. Qualified leads are tracked manually from the inbox. Dashboard: recommended as saved queries with a read-only ClickHouse user; no in-site dashboard until authentication exists. Campaign IDs `sydney-webdesign`, `west-sydney-web`, `tradie-websites`, `removalist-web`, `ecommerce-starter`, `website-redesign`, `business-automation` pass the sanitiser and are **not** added to `APPROVED_CAMPAIGNS`.

## 9. Studio performance findings (`docs/studio-gpu-optimisation-backlog.md`)

Real-GPU run (Iris Xe, Chrome 158): first-entry idle 31.9 fps with a p99 frame gap of 617 ms (main-thread blocking after "ready", since the canvas renders on demand), 48 fps while moving, heap 15 → 60 MB, DOM nodes ×4.3 and listeners ×3.8 after two re-entries. Not a proven leak. Backlog G1–G10 (re-entry growth first), to be done on a separate branch with visual parity. The Studio is unchanged here and stays fully 3D.

## 10. Client credibility (`docs/client-testimonial-kit.md`)

Testimonial request, outcome questionnaire, consent handling and a prioritised client list built from the portfolio evidence register. No message sent. Google Business Profile not reviewed (no authorised access in this session).

## 11. Tests and gates

All on Node 22.23.1, against the candidate build (`next start`, port 3300), 4 December 2026.

| Gate | Result |
|---|---|
| `npm run build` (lint → typecheck → Node tests → `next build`) | Exit 0 (430/430 Node tests). Re-run on the final tree before the last commit; result in the pull request |
| Playwright, full suite, 1 worker | **163/163 passed**, 0 failed, 0 flaky. Run in two parts after the session was interrupted at test 121: tests 1–120 passed with no failure reported; the 43 not yet run (`studio-immersive`, `virtual-studio`, `wild-pest-solutions`) were re-run and passed (9.5 min) |
| Production-gate test (`QA_PROD_GATE_URL`) | Passed against a second local server started with `VERCEL_ENV=production` (route 404; control: 200 without it). GET only, no production request |
| Visual QA (390, 768, 1024, 1440, 1920, 2560 px × standard/reduced motion; `/`, `/work`, two case studies, `/contact?service=…`, Sydney service) | 72/72 combinations: no horizontal overflow, no broken images, one H1, rail aligned with the content column (delta 0 px) and scrollable with four edge gradients, a single correct preselection that stays editable, every `tel:` and `wa.me` link equal to `+61423332037`. Console errors: only the Vercel-only `/_vercel/speed-insights/script.js` 404 under local `next start`; no hydration errors. Analytics and contact were fulfilled locally before navigation |
| Independent review (read-only agent, full diff) | No blockers. Fixed: user-agent claim corrected with evidence, two ad descriptions over 90 characters, guard message scope, line references, landing-page count, service-key assertion |

## 12. Owner decisions

Nothing in this table has been applied. Each item is a recommendation; the evidence is in the linked document.

| Area | Decision needed | Recommendation | Source |
|---|---|---|---|
| Pricing | D1 e-commerce floor: $3,500 or $4,000 | $3,500 (already on the service page and cost guide; only the contact note says $4,000+) | `commercial-pricing-review.md` §3 |
| Pricing | D2 what the $500 basic website includes | Owner supplies the list; publish it next to every $500 mention | same |
| Pricing | D3 homepage "Professional websites from $500" | Change to "Basic small business websites from $500 AUD" | same |
| Pricing | D4 maintenance and hosting starting prices | Owner supplies figures; maintenance is the largest non-brand search demand | same; §5 above |
| Pricing | D5 prices in structured data / D6 GST wording | Keep prices out of JSON-LD until D1–D4 settle; state GST once the owner confirms the tax position | same |
| Campaigns | Approve the seven campaign IDs, budgets and launch | Approve IDs first (adds them to `APPROVED_CAMPAIGNS` in a reviewed commit); validate keywords and budgets in Keyword Planner; no spend before D1 for e-commerce | `marketing-campaign-strategy.md` |
| Testimonials | Send requests to clients | Owner sends personally, starting with Fresh Stop (only recorded approval) | `client-testimonial-kit.md` |
| Google Business Profile | Review name, phone, service area, categories | Owner checks against the site; it may explain the Merrylands rankings (unverified) | `client-testimonial-kit.md` §5 |
| Reporting infrastructure | Dashboard option | Saved ClickHouse queries under a read-only user; no in-site dashboard until authentication exists | `lead-measurement-plan.md` |

Known limitations: no field Core Web Vitals (CrUX locked on the connector plan); no post-deployment ranking evidence yet; the Studio GPU investigation is a separate Phase 4 branch.

## 13. Commits and preview

Listed in the pull request.
