# Production growth — Phase 2 report (4 December 2026)

Branch `feat/production-growth-phase-2` from `origin/main` 650d10d (includes PR #83). Feature log: `odd/tasks/production-growth-phase-2.md`. Statements are labelled **Verified** (observed evidence), **Assumption** or **Recommendation**.

## 1. Executive summary

The production site is already fast and technically clean. Production Lighthouse medians and an independent crawl found no technical SEO defect to fix. The verified weaknesses were commercial:

- Thin case studies: 14 of 20 had no business, search or enquiry detail.
- The highest-impression service page, `/services/web-design-sydney`, led with the project carrying the weakest evidence.
- There was no way to measure form starts or traffic sources.
- Contact-route hardening had some gaps.

This branch fixes those with evidence-backed changes. It does not touch the Gilt & Ruby identity, pricing, the immersive Studio or the homepage.

## 2. Verified problems discovered

| # | Problem | Evidence |
|---|---|---|
| P1 | Case studies were thin: pages had 252–412 words including site chrome, and only 6 of 20 projects set `challenge`, `searchImplementation` or `enquiryWorkflow`. | Production crawl; registry audit |
| P2 | The On Call Trailers case study said the car trailer was enquiry-only. The live site links the car carrier to its own booking listing. | Live HTML, 4 Dec 2026 |
| P3 | `/services/web-design-sydney` (980 impressions, 0 clicks, average position 57.8 over 90 days) featured Maple Rentals. That live site carries no AB Web Studio credit, and its static HTML exposes no verifiable features. | GSC; live HTML |
| P4 | Analytics could not measure form starts, referrer or campaign attribution, or Studio entrance clicks. | `app/web-vitals.tsx` at 650d10d |
| P5 | The contact rate limit was keyed per full IPv6 address, so a /64 holder had unlimited budgets. Reply-to accepted `a@x.com,b@y.com`. Unicode line separators and C1 controls survived into the subject. ClickHouse credentials could be sent over `http:`. | Security review plus probes |

## 3. Completed improvements

See the commit list in section 16. Each item has tests.

## 4. Files changed

`git diff --stat origin/main...feat/production-growth-phase-2` (see the PR).

## 5. Performance

All figures are **Lighthouse 13.7.0 laboratory** medians, not field data.

- **Field data:** Core Web Vitals field (CrUX) data was unavailable. The PageSpeed Insights API returned HTTP 429 (keyless quota), and the Advanced GSC Core Web Vitals tool is locked on the free plan.
- **TBT is not INP:** Total Blocking Time is a lab proxy for main-thread blocking. It is not a measurement of Interaction to Next Paint.
- **Runner:** headless Chrome, simulated throttling (Lighthouse defaults), 5 runs per route and form factor, executed sequentially.
- **Failed runs:** runs that aborted with `NO_NAVSTART`, a transient Chrome error, were excluded. The count is shown where it is not 5. The runner's own summary had counted one failed run as LCP 0, so the medians were recomputed from the raw JSON.

### Production baseline — https://www.abwebstudio.com.au, 4 Dec 2026

| Route | Mobile P / LCP / CLS / TBT | Desktop P / LCP / CLS / TBT | A11y · SEO · BP (m/d) |
|---|---|---|---|
| `/` | 99 / 1.89 s / 0.001 / 55 ms | 100 / 0.48 s / 0.002 / 1 ms (n=4) | 100·100·100 / **97**·100·100 |
| `/services` | 100 / 1.22 s / 0.014 / 78 ms | 100 / 0.39 s / 0.001 / 0 ms | 100 all |
| `/services/web-design-sydney` | 99 / 1.21 s / 0.014 / 118 ms | 100 / 0.42 s / 0.001 / 0 ms | 100 all |
| `/services/ecommerce-website-development` | 98 / 1.21 s / 0.013 / 146 ms | 100 / 0.39 s / 0.001 / 1 ms | 100 all |
| `/work` | **92 / 3.31 s** / 0.000 / 124 ms (n=4) | 100 / 0.64 s / 0.000 / 1 ms | 100 all |
| `/work/hf-removals-adelaide` | 98 / 1.06 s / **0.099** / 52 ms | 100 / 0.29 s / 0.000 / 0 ms | 100 all |
| `/work/on-call-trailers` | 100 / 1.06 s / 0.001 / 84 ms | 100 / 0.30 s / 0.000 / 0 ms | 100 all |
| `/guides/website-cost-australia` | 99 / 1.06 s / 0.000 / 132 ms | 100 / 0.29 s / 0.000 / 0 ms (n=4) | 100 all |
| `/about` | 98 / 2.01 s / 0.001 / 136 ms | 100 / 0.44 s / 0.000 / 0 ms | 100 all |
| `/contact` | 99 / 1.06 s / 0.021 / 123 ms | 100 / 0.29 s / 0.001 / 0 ms | 100 all |
| `/studio` (headless; see §11) | 99 / 1.67 s / 0.000 / 93 ms | 100 / 0.40 s / 0.000 / 0 ms | 100 all |

- **Server response:** production TTFB was 7–8 ms at the median on every route, served from the Vercel edge cache.
- **Re-run:** the three mobile routes that overlapped with the crawl were re-run on a clean machine. They returned the same medians: home 1.89 s, `/services` 1.22 s and `/services/web-design-sydney` 1.21 s.
- **Smoke test (homepage, mobile):** 182 KB of JavaScript, 61 KB of CSS, 5 font files and 0 third-party requests.

**Findings from the baseline:**

1. **Mobile `/work` LCP of 3.31 s.**
   - The LCP element was the hero lead paragraph.
   - It faded in from `opacity: 0`, and Chrome does not count transparent text as painted.
   - **Fixed in c8744ea.**
2. **Desktop `/` accessibility score of 97.**
   - Lighthouse flags low contrast (2.61:1) on the 12 px project-name captions in the decorative work wall.
   - The work wall is `aria-hidden` and purely decorative, so WCAG 1.4.3 exempts it.
   - Not changed: this is the brand's hero.
   - **Recommendation:** if the score matters, raise caption opacity from 0.62 to about 0.85.
3. **Mobile `/work/hf-removals-adelaide` CLS of 0.099.**
   - It appeared in 3 of 5 runs and was caused by a web-font swap reflowing the long hero title.
   - `next/font` already applies metric-adjusted fallbacks.
   - The value is under the 0.1 "good" threshold and was not changed.

### Local A/B — `next start`, base 650d10d vs branch, same machine and runner

Each candidate was built and served locally with `next start`.

- Base (650d10d) ran on port 3201.
- The branch ran on port 3200, built at 14e0c46, which includes c8744ea and every change that affects performance. Later commits change only labels and copy.
- Local Best Practices reads 96 on both builds because the servers are plain-HTTP localhost. The score is identical for both, and production scores 100.

| Route | Base mobile P / LCP / TBT | Branch mobile P / LCP / TBT | Desktop (base → branch) |
|---|---|---|---|
| `/` | 98 / 2.19 s / 108 ms | 98 / 2.19 s / 120 ms | 100 / 0.68 s → 100 / 0.67 s |
| `/services/web-design-sydney` | 100 / 1.52 s / 50 ms | 100 / 1.51 s / 56 ms | 100 / 0.50 s → 100 / 0.54 s |
| `/work` | **85 / 4.31 s** / 55 ms | **99 / 1.37 s** / 79 ms | 100 / 0.33 s → 100 / 0.33 s |
| `/work/on-call-trailers` | 100 / 1.36 s / 61 ms (n=4) | 100 / 1.36 s / 49 ms | 100 / 0.33 s → 100 / 0.33 s |
| `/contact` | 100 / 1.06 s / 46 ms | 100 / 1.06 s / 48 ms | 100 / 0.29 s → 100 / 0.29 s |

**Branch LCP spread for mobile `/work`:** 1.366–1.371 s across 5 runs. The base was at about 4.3 s.

**Contamination:** a unit-test run overlapped part of the branch batch. The LCP medians are within 5 ms of each other, but the TBT differences are within run-to-run noise (spread 27–160 ms on unchanged routes), so they are not attributed to the change.

**CLS:**
- Desktop `/services/web-design-sydney` rose from 0.001 to 0.012, because its intro now has one more sentence that reflows during the font swap.
- Desktop `/work` rose from 0.000 to 0.005.
- Both are far below 0.1.

## 6. Technical SEO findings (production crawl, 4 Dec 2026)

**Verified:**

- **Sitemap:** 39 URLs, counted dynamically from `/sitemap.xml`. The crawl covered 47 URLs, including 7 `?service=` contact variants.
- **Status:** no non-200 responses and no redirect chains.
- **Canonicals:** the contact variants canonicalise to `/contact`, and every other page is self-canonical.
- **Indexing:** no `noindex`. Every page has exactly one H1, and none is missing a title, description, Open Graph tags or image alt text.
- **Crawl depth:** maximum 2.
- **Structured data:** Organization, ProfessionalService, Person and WebSite site-wide, plus Service, FAQPage, BreadcrumbList, Article, CreativeWork and CollectionPage where relevant.
- **robots.txt:** allows crawling, disallows `/api/`, and lists the sitemap.
- **External links:** the only failure was LinkedIn returning 999, which is LinkedIn's bot block. The link is not broken.

**Observations (no change made):**

- Case studies sit at depth 2 and receive only 4–11 internal links. The enrichment in P1 adds unique content to them, but not links.
- The 7 location and audience landing pages were added on 3 December 2026 (#82). Search Console has no impressions for them yet, which is expected for pages one day old.

## 7. Keyword-to-page strategy

**Evidence:** Search Console, URL-prefix property `https://www.abwebstudio.com.au/`, 5 Sep – 3 Dec 2026 (web).

- The domain property is not accessible to this account.
- No search-volume source was available, so no volumes are stated.
- Positions are impression-weighted averages, not rank tracking.

| Search intent | Owner page | Current evidence | Notes |
|---|---|---|---|
| Brand ("ab web studio", "ab web") | `/` | Homepage: 22 of the site's clicks, average position 7.5 | Keep |
| Web design Sydney / website design Sydney / affordable web design Sydney | `/services/web-design-sydney` | Positions 50–90, 0 clicks | Title now states the approved $500 offer. Ranking needs authority and links, not more pages |
| Website development Sydney / web design & development | `/` (title "Website Design & Development Sydney") | Sparse | Homepage untouched: it earns the clicks and ranks about #1 for "web design merrylands" |
| Web design Western Sydney / Parramatta | `/services/web-design-parramatta` | New page (3 Dec) | Its body already covers Western Sydney, so no separate Western Sydney page (avoids cannibalisation) |
| Web design Penrith | `/services/web-design-penrith` | New page | — |
| Small business website design | `/services/small-business-website-design` | New page | Carries the $500 basic-website offer |
| Tradie website development | `/services/web-design-for-tradies` | New page | — |
| E-commerce website development Sydney | `/services/ecommerce-website-development` | Positions 89–95 (Sydney), 28–52 (Adelaide) | Adelaide variants rank better. The Adelaide case studies (Adelaide Wholesale Tyres) support that intent |
| AI automation for Australian businesses / custom business software | `/services/custom-software-business-systems` | "custom business software" position 87 | — |
| Technical SEO Sydney | `/services/seo-local-visibility` | 13 impressions, position 27 | — |
| Website maintenance / support | `/services/website-maintenance` | 680 impressions, position 55, 0 clicks | The largest unconverted impression pool after web design Sydney |
| Website cost Australia | `/guides/website-cost-australia` | New page | — |
| Client brand names (MRK, ZQ, HF…) | `/work/<slug>` | MRK: 6 clicks, 16% CTR, position 4.9 | Case studies already capture client-brand searches, which is why enriching them was prioritised |

**Cannibalisation:**

- "web studio" impressions are split across six URLs (positions 33–71). This is a generic, non-commercial query, so no action was taken.
- The homepage title and `/services/web-design-sydney` both say "Sydney". Search Console shows Google already assigns "web design sydney" to the service page. **Recommendation:** watch for a month before changing the homepage title.
- No new suburb pages were created.
- Homepage `<title>` is "Website Design & Development Sydney" and the service page is "Web Design Sydney". The overlap is real but the homepage earns brand and Merrylands clicks at position ~1–7 while the service page holds the generic "web design sydney" impressions. Changing the homepage title risks the only clicking page, so it stays.

**Title accuracy:** "Web Design Sydney | Websites from $500 AUD | AB Web Studio" uses the approved offer wording. The page's hero intro now ends with the approved sentence "Basic small business websites start from $500 AUD. Typical custom projects cost more, and final pricing depends on scope.", so a searcher sees the same claim with its limit at the point of landing (987a6bc). The FAQ already gives custom ranges.

### 30 / 60 / 90-day plan (from the GSC baseline above)

| Window | Action | Measure (GSC, URL-prefix property only) |
|---|---|---|
| 0–30 days | Merge this release. Request indexing for `/services/web-design-sydney` and the enriched case studies. Leave the 7 new landing pages alone. | CTR and impressions for "web design sydney" queries on the service page; baseline 980 impressions, 0 clicks, position 57.8 |
| 0–30 days | Ask credited clients for a footer-credit link where missing (register lists them) | Referring pages in GSC Links |
| 31–60 days | Rewrite `/services/website-maintenance` title/intro around the "website maintenance / support Sydney" queries that already produce 680 impressions; add one verified case-study link | Baseline 680 impressions, 0 clicks, position 54.8 |
| 31–60 days | E-commerce: Adelaide queries rank 28–52 vs Sydney 89–95. Strengthen the Adelaide Wholesale Tyres case study link from the service page rather than creating an Adelaide page | Baseline 484 impressions, 1 click, position 75.1 |
| 61–90 days | Review first impressions for Parramatta, Penrith, tradies, small-business and cost-guide pages; only then adjust their titles. Consolidate any page with zero impressions after 90 days rather than adding more | Per-page impressions; no new location pages |
| 61–90 days | Re-run this crawl and compare page-level positions; decide on the homepage title only if the service page reaches page 1–2 for "web design sydney" | Query-level position for both URLs |

## 8. Conversion improvements

**Verified:**

- **Offer:** the $500 offer appears in the approved wording on the homepage hero, the small-business page, the service FAQs and the enquiry options. It is unchanged.
- **Contact options:** phone 0423 332 037, WhatsApp and enquiry@abwebstudio.com.au are unchanged.
- **Proof on the Sydney service page:** it now leads with a credited Sydney client project. Its title states the starting offer in plain language instead of "Custom Next.js Websites".

**Recommendation — pricing consistency:**

- `landing-data.ts:425` already records a conflict that needs an owner decision, not a code change.
- The e-commerce catalogue range ($3,500–$6,000) conflicts with the contact scope note ("$4,000+").
- Pricing was not changed.

## 9. Portfolio improvements

- Nine credited projects gained verified challenge, search or enquiry detail.
- One factual correction was made (On Call Trailers).
- Every remaining open question is in `docs/portfolio-missing-information-2026-12.md`: build credit, dates, outcomes, testimonials, consent and contradictions.

## 10. Security findings

`npm audit --omit=dev`: 0 vulnerabilities. No CRITICAL or HIGH findings.

**Fixed:**

- IPv6 /64 rate-limit subject, including dotted and hex IPv4-mapped addresses.
- Plain-mailbox reply-to.
- Control and line-separator stripping in single-line fields.
- HTTPS-only ClickHouse writes.
- An independent verifier ran differential probes against the baseline and found one blocker: repeated spaces were being collapsed. It was corrected in 6b3ef5b.

**Not changed — Recommendations:**

- **CSP:** remove `'unsafe-inline'` through Next's experimental SRI hashes, in a separate PR, staged with Report-Only. Nonces would force dynamic rendering of every page and lose CDN caching (`node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`).
- **CSP reporting:** `CSP_REPORT_ONLY` sets no `report-to` endpoint, so it currently collects nothing.
- **Upstash outage handling:** contact requests during an outage wait up to 3 s each. A backoff is safe, but it needs a test-reset hook for the module state.
- **Honeypot:** consider a minimum fill time and a non-silent honeypot response, so autofill cannot silently drop real leads.

**Email DNS (read-only, 1.1.1.1):**

- DMARC is already published: `v=DMARC1; p=none; rua=mailto:enquiry@abwebstudio.com.au`. The DMARC task is complete.
- Apex SPF: `redirect=icloud.com`. `send.` subdomain SPF: `include:amazonses.com` (Resend).
- DKIM is present at `resend._domainkey` and `sig1._domainkey`. MX is iCloud.
- DNS cannot prove that the reporting mailbox is monitored. The owner should confirm that DMARC aggregate reports are arriving.

## 11. Virtual Studio findings

- This release does not change `app/studio`: `git diff 650d10d..HEAD -- app/studio` is empty. The only code the Studio shares with the changed files is the analytics beacon and `globals.css`. The `/work` keyframe change does not apply to the Studio.
- The Studio stays fully 3D. No 3D, animation, wildlife, pedestrian or interaction feature was disabled.
- The existing Studio Playwright specs ran against the branch build in headless SwiftShader. They cover:
  - one renderer across departments;
  - context loss and deferred disposal;
  - touch orbit and keyboard;
  - the guided tour and quote journey;
  - sound defaults, the wildlife caption, the map;
  - phone DPR caps and shader warm-up.

  Results are in §12.
- **Headless Lighthouse:** mobile performance 99, LCP 1.67 s. Headless SwiftShader does not represent GPU frame timing.
- **Not run in this release:** the headed GPU frame-timing and memory measurement (`studio-frames.mjs`: blank-page calibration, idle and moving fps, heap after cycling rooms and re-entering). It is recommended as a follow-up. It needs an uncovered Chrome window on the owner's machine, because occluded windows drop to 1 Hz.

## 12. Tests

- **Node:** `npm test` passes 422/422 at e8f368e. `npm run verify` and `npm run build` exit 0 on Node v22.23.1. `npm audit --omit=dev --audit-level=high` finds 0 vulnerabilities.
- **New browser spec:** `tests/e2e/analytics-events.spec.mjs` (5 tests) passes on the branch. Against base 650d10d, 4 of its 5 tests fail, which is the expected RED. The honeypot test passes trivially on base, because base never sends form starts.
- **Enquiry and contact specs:** `enquiry-offer`, `contact-form-a11y`: 7/7 pass.
- **Full Playwright suite** (159 tests, one worker, headless SwiftShader, branch build): 152 passed, 6 failed, 1 skipped. Every failure was classified:
  - **Pre-existing, also failing on base 650d10d:**
    - `opendesign-preview` form posts and failure reporting (×2);
    - `production-contracts` footer service count: expected 7, found 12;
    - `virtual-studio` phone landscape, 180 s timeout. Studio files are unchanged in this release.
  - **Passed on re-run:**
    - `cinematic-redesign` at 1920 px. The first run failed with `net::ERR_NETWORK_CHANGED`.
    - `virtual-studio` touch orbit. The first run hit a screenshot stability timeout.

## 13. Analytics verification (browser, intercepted requests)

Every `/api/analytics` and `/api/contact` request in the browser tests was intercepted. No real enquiry or event was sent.

**Verified in the browser:**

- **Form start:** exactly one `form_start`, carrying no field values.
- **Honeypot:** filling only the honeypot field does not count as a form start.
- **Repeat enquiries:** each delivered enquiry ends its lifecycle, so two enquiries produce two `form_start` and two `project_enquiry` events.
- **Attribution:** the landing `page_view` carries the attribution label, and a later client-side navigation does not.
- **Studio entrance:** links to `/studio` are labelled `studio_entry`.

**Covered by unit tests and code:**

- **Contact clicks:** phone, email, WhatsApp, portfolio, outbound and project CTA labels.
- **Server-side label screening.**
- **Studio enquiries:** `cta_click` and `project_enquiry` events with path `/studio`.

**Privacy model:**

- **Closed vocabularies:** source, medium and campaign values are mapped to fixed lists; anything outside them is stored as `other` or `unlisted`.
- **Campaign names:** stored only when listed in `APPROVED_CAMPAIGNS` (`app/lib/analytics-labels.ts`). Approved since 6 December 2026: `gbp` and `gbp-booking`.
- **Personal-looking values:** recorded as `redacted`. This covers five or more digits, `@`, spaces, tokens and over-long values.
- **Referrers:** reduced to the registrable domain. IP and internal hosts become `private`.
- **Server-side check:** the endpoint re-screens every label against its event's vocabulary.
- **Honouring opt-outs:** Do Not Track and Global Privacy Control are respected.
- **Stored values come from closed vocabularies** (e83226d), so a direct POST can no longer store a name shaped like a slug or domain:
  - **Paths:** stored only when they are site routes; anything else becomes `/(other)`.
  - **Portfolio slugs:** stored only when they are in the project registry.
  - **Outbound links and referrers:** stored only as a known source (google, linkedin...), `client:<project-slug>`, or `other`.

**Reporting:**

- Read-only queries are in `docs/analytics-queries.sql`.
- The schema has no session or visitor identifier. All figures are event counts, not unique-session conversion rates.

## 14. Remaining risks and blockers

- **Field Core Web Vitals:** not available. The PSI quota is exhausted and CrUX is locked.
- **Headed Studio GPU measurement:** not run before release; completed after deployment (§18).
- **Responsive screenshots at 10 widths:** not completed before release; completed on production after deployment, 200/200 combinations without problems (§18).
- **Pre-existing advisories:**
  - The work-wall caption contrast is a decorative exemption.
  - The HF Removals CLS is 0.099.
  - The security items are in `docs/security-hardening-proposal-2026-12.md`.

## 15. Information required from the owner

- Campaign names to add to `APPROVED_CAMPAIGNS` before running tagged campaigns.
- Confirm the production `CLICKHOUSE_URL` uses `https://`. The branch refuses to send credentials over http, except to localhost.
- Confirm that DMARC aggregate reports to enquiry@abwebstudio.com.au are being received.
- E-commerce price wording: the catalogue says $3,500–$6,000, but the scope note says $4,000+.
- Client confirmations listed in `docs/portfolio-missing-information-2026-12.md`.

## 16. Commits

`git log --oneline 650d10d..HEAD` on `feat/production-growth-phase-2` (listed in the PR).

## 17. Preview

The Vercel Preview for the pull request is linked in the PR.

## 18. Post-deployment closure (added 4 December 2026, Phase 3)

Phase 2 was merged as e22ec6d and deployed. The open items in §11 and §14 were closed as follows. Details and the Phase 3 changes are in `docs/phase-3-commercial-growth.md`.

### Production Lighthouse after deployment

Same runner and routes as §5 (Lighthouse 13.7.0, headless Chrome 158, simulated throttling, 5 runs each, sequential), 2026-12-04 03:24–03:47 UTC. 110 of 110 runs valid, none excluded. **This run blocked `/api/analytics` and `/api/contact`.** Laboratory data only.

| Route | Mobile P / LCP / CLS / TBT (baseline → after) | Desktop P / LCP / CLS / TBT (after) |
|---|---|---|
| `/` | 99 / 1.89 s / 0.001 / 55 ms → **94** / 1.89 s / 0.001 / **181 ms** (see note) | 100 / 0.48 s / 0.002 / 0 ms |
| `/services` | 100 / 1.22 s / 0.014 / 78 ms → 98 / 1.22 s / 0.014 / 175 ms | 100 / 0.39 s / 0.001 / 0 ms |
| `/services/web-design-sydney` | 99 / 1.21 s / 0.014 / 118 ms → 99 / 1.21 s / 0.015 / 92 ms | 100 / 0.41 s / 0.012 / 0 ms |
| `/services/ecommerce-website-development` | 98 / 1.21 s / 0.013 / 146 ms → 99 / 1.21 s / 0.014 / 107 ms | 100 / 0.39 s / 0.001 / 0 ms |
| `/work` | 92 / **3.31 s** / 0.000 / 124 ms → 99 / **1.21 s** / 0.003 / 115 ms | 100 / 0.33 s / 0.005 / 0 ms |
| `/work/hf-removals-adelaide` | 98 / 1.06 s / **0.099** / 52 ms → 100 / 1.06 s / **0.000** / 50 ms | 100 / 0.29 s / 0.000 / 0 ms |
| `/work/on-call-trailers` | 100 / 1.06 s / 0.001 / 84 ms → 99 / 1.06 s / 0.001 / 121 ms | 100 / 0.29 s / 0.000 / 0 ms |
| `/guides/website-cost-australia` | 99 / 1.06 s / 0.000 / 132 ms → 99 / 1.06 s / 0.000 / 99 ms | 100 / 0.29 s / 0.000 / 0 ms |
| `/about` | 98 / 2.01 s / 0.001 / 136 ms → 98 / 2.00 s / 0.001 / 124 ms | 100 / 0.45 s / 0.000 / 0 ms |
| `/contact` | 99 / 1.06 s / 0.021 / 123 ms → 99 / 1.06 s / 0.021 / 104 ms | 100 / 0.29 s / 0.001 / 0 ms |
| `/studio` | 99 / 1.67 s / 0.000 / 93 ms → 99 / 1.67 s / 0.000 / 104 ms | 100 / 0.40 s / 0.000 / 0 ms |

Accessibility, SEO and Best Practices are unchanged: 100 everywhere except desktop `/` accessibility 97 (the decorative caption exemption in §5). Median server response time 7–8 ms on every route.

- **Confirmed improvement:** mobile `/work` LCP 3.31 s → 1.21 s (c8744ea), matching the local A/B.
- **Mobile `/` TBT is not a regression.** The five post-deploy runs ranged 126–646 ms; the 646 ms run's main-thread time was dominated by document layout and unattributable work, not script. The baseline's own re-run (§5) already ranged 76–206 ms. A confirmation batch of 5 runs at 2026-12-04 05:19–05:20 UTC (analytics blocked) returned **P 99, TBT 94 ms, LCP 1.89 s**. JavaScript transferred changed by +1.4 KB. The three extra requests in the post-deploy runs are the beacon's `fetch` fallback after the blocked `sendBeacon` calls, an artefact of blocking.
- **Mobile `/work/hf-removals-adelaide` CLS** read 0.000 after deployment (0.099 in the baseline, 3 of 5 runs). Not attributed to a change; font-swap timing varies by run.
- **Field data:** still unavailable (CrUX lookup locked on the connector's plan). No field Core Web Vitals claim is made.

### Analytics written by the §5 baseline

The §5 baseline runner did **not** block `/api/analytics`. Its 125 production page loads (110 runs + 15 re-runs, 2026-12-04 01:18–01:46 UTC) received **375** HTTP 204 responses from the endpoint. A 204 means the requests were accepted, so test page views and Web Vitals were very likely stored, though a 204 alone does not prove every event persisted. The stored `user_agent` cannot separate them: the runs sent Lighthouse's standard emulated Chrome 158 strings (Android "moto g power (2022)" and macOS) with no Lighthouse marker (read from the saved reports' `environment.networkUserAgent`). No record was deleted. `docs/analytics-queries.sql` documents the window and all twelve queries exclude it (pinned by `tests/analytics-queries.test.mjs`); the exclusion also drops any genuine visits in those 29 minutes. Every later production run blocked the endpoint before navigation (0 analytics responses in the post-deploy batch), and `playwright.config.mjs` now refuses the production host unless `QA_ALLOW_PRODUCTION=1` is set for a spec that blocks writes itself.

### Responsive QA on production

`responsive.mjs` against production checked **200 route × width × motion combinations** (10 widths from 320 to 2560 px, standard and reduced motion), with `/api/contact` and `/api/analytics` fulfilled locally: **0 problems, 0 soft-image warnings, 0 small-target warnings**.

Manual review of its screenshots found one defect the automated checks could not see: on `/work` the sector filter rail started at the viewport edge at every width, because `margin: 0` overrode the container's automatic inline margins. Fixed in Phase 3 commit 3502098 (`app/work/compositions.css`), with a browser test that measures the rail against the content column at 1440 and 2560 px, and a phone-width test that pins horizontal scrolling inside the viewport and the four-layer edge gradient (ink fades and gold cues).

### Headed Studio GPU measurement

Run once against production on a real GPU (Intel Iris Xe, Chrome 158, 1440 × 900 window): calibration 60 fps; first-entry idle 31.9 fps with p99 617 ms; moving through all departments 48 fps; heap 15.4 → 60.2 MB, DOM nodes 804 → 3,479 and listeners 1,826 → 6,852 after two leave/re-enter cycles; one canvas, no errors. These justify investigation but do **not** establish a leak. The investigation plan and backlog are in `docs/studio-gpu-optimisation-backlog.md`, to be done on a separate branch.

### Pre-existing browser failures from §12

Fixed in Phase 3 commit f6a707f without removing an assertion: the OpenDesign form tests now choose the required service; the footer test derives its expected list from the service and landing-page registries (and still pins the first seven names); the Studio phone-landscape test reads all room-button sizes in one call instead of 63 software-rendered round trips, with the same assertions and timeout. The skipped production-gate test needs `QA_PROD_GATE_URL`, and passes against the live site (GET only).
