# Commercial growth — Phase 3

Objective: close the Phase 2 production verification, then make verified, low-risk improvements that bring qualified enquiries, with research, pricing and campaign documents for owner decisions.
Branch: `feat/commercial-growth-phase-3` (from origin/main e22ec6d). Delivery: one PR, not merged without separate authorisation. Test runners: `npm run verify` (Node), Playwright `tests/e2e` against `next start` on port 3300.

## Specs

- **S1 — Phase 2 closure.** "Recover the existing production responsive QA process." "Complete the headed Chrome Studio GPU measurements." "Complete the post-deployment production Lighthouse benchmark." "Compare production results against the previous baseline." "Update the Phase 2 engineering report." "Block analytics writes and mock contact submissions during browser QA." "Do not claim real hardware GPU performance from SwiftShader measurements."
- **S2 — Pre-existing test failures.** Resolve: "OpenDesign preview form submission", "OpenDesign preview failure reporting", "Footer service-count contract: expected 7, actual 12", "Virtual Studio phone-landscape timeout". "For the footer, derive expectations from the canonical service registry rather than hardcoding an outdated count." "For the Studio, investigate real device performance and readiness conditions before modifying timeout settings." "Investigate the skipped test and the two previously flaky tests as well." "Do not remove valid assertions, hide failures or weaken functionality simply to achieve green tests."
- **S3 — Worktree.** "Create an isolated branch: `feat/commercial-growth-phase-3`". "Protect all existing uncommitted work, especially the separate immersive Sydney Studio development."
- **S4 — Commercial SEO.** "Use the authorised AB Web Studio Search Console URL-prefix property." "Do not invent keyword volumes, competitor traffic or ranking improvements." "Do not immediately rewrite the recently deployed Sydney service page or seven new landing pages without new evidence." "Do not create doorway pages or mass-generated suburb content."
- **S5 — Competitors.** "Research at least eight genuine Australian web design and development competitors, including relevant Western Sydney agencies." "Record source URLs and the date of observation." "Do not copy competitors' designs, wording or proprietary assets." Output `docs/competitor-analysis-2026-12.md`.
- **S6 — Pricing.** "Produce a pricing reconciliation table for owner approval." "Do not independently change commercial pricing or introduce unapproved guarantees." "Make the $500 offer attractive without implying that advanced custom websites are included at that price." Output `docs/commercial-pricing-review.md`.
- **S7 — Enquiries.** "Preserve the existing contact architecture unless evidence supports a change." "Do not create duplicate enquiry systems or additional forms without a clear commercial benefit." "Do not add intrusive popups, countdown timers, fake discounts or fabricated availability."
- **S8 — Credibility.** "Prepare professional client testimonial requests and project-result questionnaires." "Do not send messages, modify client websites or publish testimonials without approval." "Do not create manipulative keyword-rich footer backlinks."
- **S9 — Measurement.** "Start with reusable reporting queries and a secure reporting specification." "Implement an internal dashboard only if existing authentication and infrastructure can support it securely." "Maintain the server-side closed vocabularies introduced in Phase 2." "Do not describe event-count ratios as unique-visitor or session conversion rates." Output `docs/lead-measurement-plan.md`.
- **S10 — Campaigns.** "Develop campaign names compatible with the approved analytics vocabulary." "Do not launch paid campaigns, spend money or change advertising account settings." Output `docs/marketing-campaign-strategy.md`.
- **S11 — Local.** "Review the current Google Business Profile presence if authorised access exists." "Do not invent physical offices, addresses, employees or service locations."
- **S12 — Identity.** "Preserve: Gilt & Ruby design …" "The Virtual Studio must remain 100% immersive 3D." "Do not redesign the website unnecessarily."
- **S13 — Gates and delivery.** lint, typecheck, test, verify, build, Playwright, responsive, targeted Lighthouse, production audit. "Push verified changes to the Phase 3 feature branch and prepare a pull request." "Do not merge Phase 3, launch advertising, contact clients, modify DNS or change approved pricing without separate authorisation." Report `docs/phase-3-commercial-growth.md`.

## Tasks

| ID | Specs | Task | Route | Status | Evidence |
|---|---|---|---|---|---|
| T1 | S1 | Production responsive QA (200 combos), headed Studio GPU, post-deploy Lighthouse, Phase 2 report | inline | done | responsive 200/0 problems; GPU run recorded; Lighthouse 110/110 valid + 5-run home confirmation; `docs/production-growth-phase-2.md` §18 |
| T2 | S2 | Fix 4 pre-existing failures, classify skip + 2 flaky | inline | done | f6a707f |
| T3 | S12 | /work sector rail misaligned at every width (found in T1 screenshots) | inline | done | 3502098, RED→GREEN; 390 px scroll + edge-gradient test added (GREEN locally) |
| T4 | S4 | GSC baseline and commercial SEO findings | inline | done | query×date pull; `docs/phase-3-commercial-growth.md` §5 |
| T5 | S5 | Competitor analysis | delegated (research worker: broad web research) | done | 10 agencies, verbatim quotes, `docs/competitor-analysis-2026-12.md` |
| T6 | S6 | Pricing reconciliation for owner approval | inline | done (owner decisions D1–D6 open) | `docs/commercial-pricing-review.md` |
| T7 | S7 | Case-study quote CTAs carry the related service | inline | done | RED on production (href "/contact"), GREEN locally 2/2 |
| T7b | S1, S9 | Playwright config refuses the production host | inline | done | `tests/playwright-config.test.mjs` RED 1 fail → GREEN 2/2 |
| T8 | S8, S11 | Testimonial and result questionnaires; GBP checklist (no access) | inline | done | `docs/client-testimonial-kit.md` |
| T9 | S9 | Lead measurement plan + queries | inline | done | `docs/lead-measurement-plan.md`, queries 8–12 |
| T10 | S10 | Campaign strategy | inline | done | `docs/marketing-campaign-strategy.md` (IDs not added to APPROVED_CAMPAIGNS) |
| T10b | S1, S12 | Studio GPU optimisation backlog (no Studio code change) | inline | done | `docs/studio-gpu-optimisation-backlog.md` |
| T11 | S13 | Gates, report, push, PR, preview | inline | in progress | Playwright 163/163 (120 + 43 after interruption); production gate passed; visual QA 72/72; independent review no blockers (fixes applied); final build + commits + PR pending |
| T12 | S9 | All 12 reporting queries exclude the test window | inline | done | `tests/analytics-queries.test.mjs` RED (query 1) → GREEN |

## Log

- L1 (2026-12-04): user brief "AB Web Studio — Phase 3: Commercial Growth, Lead Generation & Production Quality" (pasted; full text in the session transcript). Key verbatim constraints are quoted in Specs.
- L2: worktree created from origin/main e22ec6d; original checkout keeps its 159 uncommitted paths untouched.
- L3: this document was created after T2/T3 commits (routing slip: it should precede the first source write). Both commits are test-first and recorded above.
- L4: failure classification — OpenDesign ×2: stale fixture (form requires a service since #79). Footer: stale count (landing pages added in #82). Studio landscape: SwiftShader ~4 fps made 63 sequential boundingBox() calls cost ~20 s per width; batched into one evaluateAll, assertions and timeout unchanged. Skipped test: production gate needs QA_PROD_GATE_URL; passes against the live site. Flaky: cinematic 1920 (ERR_NETWORK_CHANGED) and touch orbit passed on re-run.
- L5: Phase 2 Lighthouse baseline runs did not block /api/analytics, so they wrote page_view events (user agent contains "Chrome-Lighthouse"). The runner now blocks analytics and contact.
- L6 (2026-12-04): resumed after an interruption. Post-deploy Lighthouse recovered from scratch (110 runs, 0 analytics writes). Mobile `/` TBT 181 ms investigated: run spread 126–646 ms, +1.4 KB JS, extra requests are beacon fetch fallbacks; 5-run confirmation 05:19–05:20 UTC gave P 99 / TBT 94 ms. Classified host noise. Correction to L5 (revised after independent review): `user_agent` IS stored (`app/api/analytics/route.ts:120`), but the saved Lighthouse reports show the runs sent standard emulated Chrome 158 strings (Android "moto g power (2022)", macOS) with no "Chrome-Lighthouse" marker, so the 375 baseline requests (01:18–01:46 UTC) can only be excluded by time window.
- L7: T7 RED was run against production (unchanged since e22ec6d, so it is the previous implementation) with analytics and contact routed before navigation; the production guard (T7b) was added afterwards, so a repeat needs `QA_ALLOW_PRODUCTION=1`.
- L8: GSC — "website development" and "local web design services near me" impressions occur on only two dates (monthly check, not demand). Merrylands queries steady at position ~1 with 0 clicks. Maintenance/support is the largest genuine non-brand group. No post-deploy ranking evidence yet.
- L9: competitor research found the Merrylands results page already holds 7+ agency suburb pages; no suburb page recommended.
- L10 (2026-12-04, second brief "Phase 3 Final Verification, Release & Deployment Preparation"): the previous session stopped with the full suite at test 121/163 and both servers gone. Tests 1–120 had no reported failure; the 43 remaining (studio-immersive, virtual-studio, wild-pest-solutions) were re-run: 43/43. Production-gate test passed against a local VERCEL_ENV=production server (404; control 200).
- L11: queries 1–7 did not exclude the test window; RED test added, exclusion applied to all 12; docs now state that the window also drops genuine visits and that a 204 does not prove persistence.
- L12: independent review (no blockers). Its user-agent finding was half right: `user_agent` is stored, but the saved Lighthouse reports show standard emulated Chrome 158 UAs without a Lighthouse marker, so the time window remains the only reliable filter. Other fixes: two ad descriptions over 90 chars, guard message scope, pricing line refs, five (not seven) landing pages, `assert.ok` on service keys.
- L13: a scripted edit corrupted capital R to "e" throughout `docs/phase-3-commercial-growth.md` (only that file; R counts of all other changed files checked); restored token by token and re-read. Wild Pest spec screenshots (11 untracked PNGs) removed with git clean; tracked qa files untouched.
