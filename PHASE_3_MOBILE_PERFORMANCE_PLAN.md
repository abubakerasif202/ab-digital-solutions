# Phase 3 — mobile performance plan

Branch to create after PR #89 is approved and merged: `feat/mobile-performance-optimisation`. No performance code is part of PR #89.

## Goal

Homepage mobile LCP of 2.5 s or less, measured the same way as the baseline, with the cinematic hero, animations and the 3D Studio kept.

## Baseline (lab, not field data)

Lighthouse 12.8.2, mobile, simulated throttling (150 ms RTT, 1.6 Mbps, 4× CPU), local `next start`, 3 runs of the PR #89 build before its final corrections.

| Metric | Run 1 | Run 2 | Run 3 | Median |
|---|---|---|---|---|
| FCP ms | 2149 | 2123 | 2123 | 2123 |
| LCP ms | 5373 | 5097 | 5073 | 5097 |
| TBT ms | 108 | 75 | 91 | 91 |

- **LCP element:** the hero `<section class="… home-hero">`, painted by its CSS background `sydney-plate-harbour-mobile.webp` (44 KB).
- **Discovery is already correct:** preloaded with `fetchpriority="high"`, in the initial document, not lazy.
- **Simulated phases (runs 2 and 3):** TTFB 458 ms, load delay 33–105 ms, load time 175–236 ms, **render delay about 4,350 ms**.
- **Unthrottled phases:** TTFB 10–14 ms, load delay 20–24 ms, load 25–47 ms, render delay 370–440 ms.
- **Transfer:** about 619 KB, 40 requests: scripts 177 KB, fonts 160 KB, images 145 KB, stylesheets 55 KB.
- **Render-blocking:** three stylesheets (22, 17, 15 KB); Lighthouse estimates about 0.9–1.1 s.
- **Largest items:** a 76 KB font (high priority), two script chunks (65 and 44 KB, 38% and 54% unused), `ab-luxury-mark-192.png` (49 KB, the manifest icon), a 47 KB font.
- **Not measured:** INP, GPU memory, real devices, field Core Web Vitals, hydration cost on its own, WebGL (the homepage Lighthouse run does not exercise the Studio).

## Reading

Render delay, not the image download, is where the time goes. The likely contributors, **each still to be proven by a trace**:

1. Render-blocking CSS from several global stylesheets imported by `app/page.tsx` and the layout.
2. Font transfer competing with CSS and the hero on a 1.6 Mbps link.
3. `home-hero-settle` (280 ms) on the hero composition, and the decorative layers painted above the background.
4. Early script execution (about 2.0–2.4 s of main-thread work at 4× CPU).

The dormant opening intro (`OpeningIntroGate` is not imported) is not a factor.

## Tasks, in order

Measure after each with 5 runs and report the median; revert any change that does not move it.

1. **Trace first.** Record a throttled mobile trace and a waterfall; split render delay into CSS, fonts, script and paint.
2. **CSS.** Drop unused rules and merge the homepage stylesheets; consider Next's `experimental.inlineCss` after reading its guide in `node_modules/next/dist/docs/`, and weigh the loss of cross-page caching.
3. **Fonts.** Find which face the 76 KB file is; subset or limit the Bricolage optical-size axis if headlines look the same; preload only what the first screen uses.
4. **Script.** Split the two partly unused chunks; defer non-critical client components (pointer effects, tickers); check the legacy-JavaScript polyfills (about 13–15 KB).
5. **Images.** Correct `sizes` on the two hero wall thumbnails (about 29 KB wasted); compress the 192 px icon.
6. **Animation.** Start the settle animation and ambient motion after first paint; keep offscreen rendering paused.
7. **Studio (separate measurements).** Adaptive device pixel ratio, texture sizes and WebGL cleanup, only with evidence from `/studio` on a real GPU.

## Rules

- Do not lazy-load the LCP image.
- Do not remove cinematic media or animation to improve a score.
- The Studio stays fully immersive 3D.
- No AWS GPU or other paid infrastructure.

## Done when

Median mobile LCP ≤ 2.5 s over 5 runs on the same settings, CLS and TBT no worse, desktop unchanged, screenshots approved by the owner, then field data checked after 28 days.
