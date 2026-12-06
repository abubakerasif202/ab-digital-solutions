# Local SEO and conversion — regression test report

6 December 2026. Final candidate `7e136a9` (PR #89, branch `feat/local-seo-conversion-alignment`), base `0acbdea`. Windows 11, Node 22.23.1. No real enquiry or analytics event was sent: every browser run intercepts `/api/contact` and `/api/analytics` before navigation.

Application code last changed in `5b301db`; `7e136a9` changes tests and documents only (`git diff 5b301db 7e136a9 -- app` is empty).

## Results on the final candidate

| Check | Command | Exit | Result |
|---|---|---|---|
| Lint, typecheck, Node tests | `npm run verify` (at `7e136a9`) | 0 | Passed; 463/463 Node tests (count taken at `5b301db`, no Node test changed since) |
| Production build | `npm run build` (at `5b301db`) | 0 | Passed; 48/48 static pages |
| Dependency audit | `npm audit --omit=dev --audit-level=high` | 0 | 0 vulnerabilities |
| Full Playwright suite, Chromium | `QA_BROWSERS=chromium npx playwright test` against `next start` of the same code | 0 | **169 passed, 1 skipped, 0 failed** (13.2 min) |
| Engine-sensitive specs, 4 more profiles | `QA_BROWSERS="firefox,webkit,mobile-chromium,mobile-webkit" QA_IGNORE_HTTPS_ERRORS=1`, over HTTPS | 0 | **156 passed, 0 failed** (6.8 min) |
| Accessibility, Lighthouse 12, home desktop, 3 runs | local build | n/a | 100 / 100 / 100; `color-contrast` passes with 0 failing nodes (was 97) |
| GitHub `verify` and Vercel preview build for `7e136a9` | PR checks | n/a | Both passed |

The five engine profiles are named Playwright projects and `tests/e2e/browser-engine.spec.mjs` asserts the real engine and its capabilities in each, so a run cannot silently use Chromium for WebKit. The non-Chromium specs were: `browser-engine`, `attribution`, `enquiry-offer`, `contact-form-a11y`, `production-contracts`, `premium-homepage`, `homepage-engineering` and `web-vitals*`. The rest of the suite ran on Chromium only. **This is Playwright's WebKit build, not Safari on a device.**

The skipped test is the `opendesign-preview` production gate (needs `VERCEL_ENV=production`).

## HTTPS and security headers

The browser runs used a local TLS proxy that forwards headers untouched, so the production CSP including `upgrade-insecure-requests` stayed active in every engine. Nothing in the CSP, HTTPS handling or security headers was weakened to make a test pass. `ignoreHTTPSErrors` is honoured only for `localhost` and `127.0.0.1` (unit-tested).

## Failures found on the way, and what they were

The first cross-engine run (on `5b301db`) had 14 failures in 156 tests. None was a site defect:

| Failure | Cause | Fix |
|---|---|---|
| Firefox, WebKit: web-vitals soft navigation | Those engines have no soft-navigation measurement | Capability check; without it the test asserts every metric belongs to the loaded document and none claims a soft navigation |
| Firefox, WebKit: window listener test | DevTools-protocol listener listing is Chromium only | Chromium keeps the original assertion and limit, unchanged; other engines assert the visible effect (one-off metrics reported once across repeated navigations) |
| WebKit: case study and web-vitals beacon counts | Playwright cannot read a Blob request body in WebKit | Bodies are read in the page where the site calls `sendBeacon`; network requests are also counted |
| Mobile: web-vitals specs | Spec clicked the desktop navigation, collapsed on mobile | Opens the menu first |
| WebKit: founder portrait `naturalWidth` 0 | The test's `scrollIntoViewIfNeeded` did not move the page under smooth scrolling; the same on untouched `0acbdea`; the image loads once scrolled | Instant scroll in the test |
| WebKit: quote click not recorded, about 1 run in 15 | The test clicked before click tracking was attached (the same effect that sends the first page view); 40 diagnostic runs showed one unhydrated click | Test waits for the landing page view first; 60 of 60 pass |
| Chromium: Global Privacy Control test waited for a beacon | The site correctly sends nothing under GPC | Asserts zero analytics requests and zero beacons |

## Pre-existing, intermittent: window listener growth

`web-vitals-listeners.spec.mjs` failed in 2 of about 12 candidate Chromium runs (limit 24, got 25 or 26) and did not fail in the final run. On the untouched baseline `0acbdea` a 30-run probe showed one run growing (`visibilitychange` +2), the candidate none. It is intermittent and predates this change. The assertion and its limit are unchanged. Root cause is a separate task: `odd/tasks/web-vitals-listener-growth.md`.

## Not run, or not possible

- **Real Safari on iOS or macOS, real Android devices, a real screen reader**: not run. WebKit results above are Playwright's engine.
- **The Vercel preview in a browser**: it sits behind Vercel login (HTTP 302), so the agent could not load it without creating a share link. The same code was tested over HTTPS locally. Production verification follows the merge; its results are reported in the pull request and are not part of this document.
- **GPU performance of the 3D Studio, load testing, INP.**
- **Real email delivery.**

## Coverage added

- `tests/local-seo-alignment.test.mjs`: budget bands, single starter price, portfolio total in `llms.txt`, attribution capture, sanitising and opt-out, approved campaigns, titles, Western Sydney visible copy, structured data, internal links, e-commerce floor.
- `tests/contact-route.test.mjs`: current and older budget values, campaign lines, hostile attribution input, body limit.
- `tests/playwright-projects.test.mjs`, `tests/e2e/browser-engine.spec.mjs`: engine selection and capabilities.
- `tests/work-wall-contrast.test.mjs`: caption contrast.
- `tests/e2e/attribution.spec.mjs`: tagged arrival reaches the enquiry; Global Privacy Control sends nothing; analytics carry no personal data.
- `tests/e2e/analytics-capture.mjs`: shared helper (in-page beacon bodies, request count, mobile-aware navigation).

## Independent security review

Read-only review of `0dc7172` (the larger change): no Critical, High or Medium findings. Low findings: a stored campaign could be replaced by a later untagged arrival (fixed in `5b301db`); the privacy wording (fixed); an untested HTTPS-bypass guard (fixed). Not changed: enquiries between about 11,400 and 12,000 bytes could now exceed the 12,000-byte limit because attribution adds up to 614 bytes (documented); a pre-existing Playwright production-guard bypass with a trailing-dot hostname; the sanitiser allows plain names that look like domains. No regular-expression backtracking (16.7 ms worst case on 1,000,000 characters). Since that review only tests, the privacy wording, and a one-line campaign-retention rule were added.

## 3D Studio

No file under `app/studio/` changed. Studio specs ran in the full Chromium suite with software rendering (SwiftShader). This says nothing about device GPU performance.

## Performance (lab data, not real-user Core Web Vitals)

Lighthouse 12, median of 3, local server; "after" was measured on `a579218` and the later changes did not touch performance.

| Route | Form | Perf before → after | LCP ms | CLS | TBT ms |
|---|---|---|---|---|---|
| `/` | mobile | 78 → 79 | 5192 → 5097 | 0.001 → 0.002 | 112 → 90 |
| `/` | desktop | 98 → 98 | 1096 → 1129 | 0.002 → 0.003 | 0 → 0 |
| `/contact` | mobile | 90 → 89 | 3412 → 3437 | 0.021 → 0.021 | 44 → 110 |
| `/contact` | desktop | 100 → 100 | 729 → 702 | 0.001 → 0.001 | 0 → 0 |
| Parramatta | mobile | 88 → 87 | 3645 → 3699 | 0.015 → 0.015 | 50 → 56 |
| Parramatta | desktop | 100 → 100 | 791 → 812 | 0.001 → 0.001 | 0 → 0 |

SEO score was 100 everywhere. Mobile LCP for the home page remains above the 2.5 s target: that is the Phase 3 task (`PHASE_3_MOBILE_PERFORMANCE_PLAN.md`), not part of this change.

## Screenshots

`docs/screenshots/local-seo/` (earlier) and `docs/screenshots/final/` (hero, desktop and mobile, on the final code).
