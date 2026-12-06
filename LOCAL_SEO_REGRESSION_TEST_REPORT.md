# Local SEO and conversion — regression test report

6 December 2026. Code commit `a579218`, base `0acbdea`. Windows 11, Node 22.23.1, local `next start`. No real enquiry or analytics event was sent: browser specs intercept `/api/contact` or fill the honeypot-free form against a mocked endpoint.

## Results

| Check | Result |
|---|---|
| Baseline build of `0acbdea` (lint, typecheck, Node tests, `next build`) | Passed |
| Lint + typecheck + Node tests on the final code | Passed, 456/456 |
| `next build` | Passed, 48/48 static pages |
| `npm audit --omit=dev --audit-level=high` | Passed, 0 vulnerabilities |
| Playwright, full suite, headless Chromium | 166 passed, 1 skipped, 0 failed (run **before** the review fixes) |
| Playwright, 7 affected spec files after the review fixes, Chromium | 42 passed |
| Playwright, 4 enquiry spec files, Firefox | Passed except the web-vitals spec (below) |
| Playwright, same files, WebKit desktop and iPhone 13 WebKit, through a local proxy | 32 passed, 6 failed (below) |
| Accessibility (Lighthouse) | 100 on all routes except home desktop at 97, unchanged from baseline |
| Horizontal overflow and page errors, 4 routes at 1440 and 390 px | 0 and 0 |

## Failures and limits

- **Skipped:** `opendesign-preview.spec.mjs` production gate (needs `VERCEL_ENV=production`).
- **WebKit over plain HTTP:** the production CSP's `upgrade-insecure-requests` makes WebKit request `https://localhost`, so nothing hydrates. The WebKit run used a test-only proxy that drops the CSP header, so CSP behaviour was **not** tested in WebKit. Verify on the HTTPS preview.
- **Remaining WebKit failures (3 per engine):** two case-study specs count analytics beacons and received none; the likely cause is that WebKit does not expose `sendBeacon` bodies to Playwright (not confirmed). The third is the web-vitals spec.
- **web-vitals-attribution spec:** fails on Firefox and WebKit, which lack the soft-navigation metric it asserts. It passed in the full desktop Chromium run. It also fails under Pixel 7 emulation on an untouched build of `0acbdea`, so that failure predates this change.
- **Lighthouse home desktop 97:** `color-contrast` on a hero work-wall caption, present before this change.
- **Not run:** real iOS or Android devices, a real screen reader, hardware GPU testing, load testing.

## Coverage added

- `tests/local-seo-alignment.test.mjs`: budget bands, single starter price, portfolio total in `llms.txt`, attribution capture, sanitising and opt-out, approved campaigns, titles, Western Sydney visible copy, structured data, internal links, e-commerce floor.
- `tests/contact-route.test.mjs`: current and older budget values, campaign lines and delivery key, hostile attribution input.
- `tests/e2e/attribution.spec.mjs`: tagged arrival reaches the enquiry; Global Privacy Control keeps it out.

## Independent review

One read-only code review found a blocker: the landing-page check used a backtracking regular expression (about 4.5 s for 26 characters, reproduced), so one request could tie up the enquiry function. Fixed with a regression test. Its other findings (privacy wording, opt-out at send time, missing end-to-end coverage, a test satisfiable by metadata, stale documents, thin Penrith change) were also addressed. The native review assessment rated the commit medium and under budget, so no native review ran.

## 3D Studio

No file under `app/studio/` changed. Studio specs ran inside the full Chromium suite with **software rendering (SwiftShader)**; the screenshots show the entry view only. This says nothing about device GPU performance.

## Performance (lab data, not real-user Core Web Vitals)

Lighthouse 12, median of 3, local server. "After" was measured before the small review fixes.

| Route | Form | Perf before → after | LCP ms | CLS | TBT ms |
|---|---|---|---|---|---|
| `/` | mobile | 78 → 79 | 5192 → 5097 | 0.001 → 0.002 | 112 → 90 |
| `/` | desktop | 98 → 98 | 1096 → 1129 | 0.002 → 0.003 | 0 → 0 |
| `/contact` | mobile | 90 → 89 | 3412 → 3437 | 0.021 → 0.021 | 44 → 110 |
| `/contact` | desktop | 100 → 100 | 729 → 702 | 0.001 → 0.001 | 0 → 0 |
| Parramatta | mobile | 88 → 87 | 3645 → 3699 | 0.015 → 0.015 | 50 → 56 |
| Parramatta | desktop | 100 → 100 | 791 → 812 | 0.001 → 0.001 | 0 → 0 |

SEO score was 100 everywhere, before and after. Contact mobile TBT varied (44 ms before, 110 ms after) on a shared laptop; 3 runs cannot separate that from noise. INP was not measured.

## Screenshots

`docs/screenshots/local-seo/` — home, contact, contact budget, Parramatta, Parramatta industries and Studio, each desktop and mobile.
