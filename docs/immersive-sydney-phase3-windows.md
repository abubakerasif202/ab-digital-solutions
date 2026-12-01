# Immersive Sydney Studio — Windows Phase 3 handoff

## What was recovered

The Windows worktree on `feat/immersive-sydney-studio` was already dirty at `ea479d4`. The WSL Nov 30 root session (`01a228d9-88e2-7653-84d1-4af3d77ccdbd`) built its `final` snapshot, then kept editing the shared Windows checkout. Compared Windows against WSL `source`, `candidate` and `final` by content after normalizing text line endings. Windows and `final` differed in four studio scene files: facade, scene, rooftop deck and department furnishings. Windows framing, sign offsets, hotspot rules and solid room walls were preserved. The WSL terrace paving was brought forward in its existing instanced batch, with a raised mortar plane to avoid coplanar overlap with the brass floor inlay. Earlier WSL source, reports and evidence were left intact.

### Historical WSL evidence (not current Windows verification)

| Evidence under the WSL project's `evidence/` | What ran |
| --- | --- |
| `final-build.log` | Final snapshot: lint, types, 354 Node tests and production compilation. |
| `baseline-seven.log` | Seven Chromium scenarios on the earlier `source` snapshot. |
| `preview-room-review/` | Nine room captures on the intermediate candidate at 1440 × 900; SwiftShader, no page errors. |
| `preview-navigation.log` | Intermediate third-person test interrupted during loading, before its walk assertions. |
| `exterior-landmarks-probe.ndjson`, `gpu-probe.log` | Two isolated landmark detail levels in six draw calls each; WSL used software WebGL and did not verify a hardware renderer. |

## Windows changes

- The staff/visitor skinned mesh has a continuous face rather than a round skull with a separate nose. The sculpt has more defined eye sockets, cheeks, jaw and nose. The head remains part of the existing batch and does not add an asset request or draw call.
- The real-time terrace has individually spaced stone pieces in the existing box batch. Glass, navigation footprint, camera routes and lift remain unchanged.
- Clicking the walking minimap hands keyboard focus back to the canvas without scrolling, so WASD, arrows and Escape remain available.
- Automatic quality now uses the existing display-cadence sampler only. The removed draw-cadence monitor could count intentionally skipped demand-renderer draws as poor performance. This corrects a quality-policy error; it does not by itself establish a frame-rate gain.

## Boundaries

The supported experience is a single real-time interactive 3D canvas, including when reduced motion is on. No video, pre-rendered environment, or 70/30 design was added; existing poster/loading and opt-out/WebGL failure support remain. The commercial pages, business data, homepage motion and portfolio assets were not changed by this pass. No site, production credentials, payment, contact delivery, or release operation was used.

## Current Windows verification

- An isolated Windows checkout, with physical dependencies and no real environment files, passed `npm run build`: lint, route type generation, typecheck, **356/356 Node tests**, and Turbopack production compilation. All seven Phase 3 source/test files were verified byte-for-byte against the working tree.
- Headed Chromium 156: **3/3** immersive scenarios passed. They cover arrival pause/replay, the same canvas across all nine rooms, reduced-motion 3D, keyboard and touch movement, minimap focus, and first-/third-person switching. The two new navigation assertions were first observed red. Before the stage-alignment fix, the canvas top was 534 px above the viewport after toggling the camera.
- Eight public URLs returned HTTP 200 on loopback; the six sampled HTML pages retained their titles and canonical tags. No live enquiry or provider integration ran.
- Visually inspected Windows captures at 320, 390, 768, 1280 and 1440 px. Sydney Opera House and the Harbour Bridge remain recognizable; rooftop paving joints, the reception and the walk controls are visible. This is stylized real-time geometry, not photorealism.
- The headed probe disabled software fallback. WebGL reported **Intel Iris Xe via ANGLE Direct3D11** in all three viewport probes (320 × 720, 768 × 1024 and 1440 × 900); all three activated with zero page errors. Desktop keyboard walk sampled a 100 ms median browser animation callback interval, with a median 112 draw submissions / 78,084 triangles per active interval at a 1418 × 705 buffer. These are browser-side counts, not GPU elapsed time or a controlled before/after benchmark.
- Isolated face comparison: one skinned draw before and after; geometry increased from 12,544 to 12,784 triangles. No new runtime dependencies or media assets.

### Local evidence locations

- `%TEMP%/ab-phase3-candidate-40a0c4a8/evidence/`: final build log (`production-build-camera-scroll.log`), source hashes, public-route smoke, and `immersive-camera-scroll/` images and Playwright JSON.
- `%TEMP%/ab-studio-phase3/visual-final/`: viewport and GPU profile JSON plus entrance, rooftop and reception images.
- `%TEMP%/ab-studio-phase3-rig-96de3ae4aa9a4ca289879343b7ce2146/humanoid-closeup.png`: isolated before/after face.
- `%TEMP%/ab-studio-phase3/red-results/` and `red-stage-results/`: navigation regression traces before fixes.

## What remains

Photorealistic characters and surfaces need authored production-quality art assets; no such character GLB was present in the recovered source. Smoothness under real Windows GPU load and physical mobile-device performance are not accepted: build a matched production baseline, capture GPU timings and profile the desktop draw queue before raising fidelity budgets. No release or commit was made.

## Release recovery (2026-12-01)

The isolated release candidate (`release/immersive-sydney-studio`, base `origin/main` 60cecc3, which is also the production deployment) was recovered and re-verified.

- **Release blocker.** `tests/home-studio-feature.test.mjs` compared the homepage's four featured rooms with every `areaLabels` value. Phase 3 grew `areaLabels` to nine destinations, so the assertion failed (355/356). The homepage keeps its intentional four-room showcase. The test now pins those four labels to `areaLabels`; nine-destination coverage stays in `tests/studio-immersive.test.mjs`.
- **Regression found by the Chromium studio suite.** Phase 3 replaced `showStage()` with an unconditional desktop `scrollIntoView` when a room panel opens. That broke main's contract that room tabs keep the page still (a 78 px jump at 1440 × 900). Main's `showStage()` behaviour is restored.
- **Integration audit.** Every line main added since the merge base (`db22a9d`) in the studio files is present in the candidate, or extended by it. The one deliberate removal is main's still-view `policy`: reduced motion now stays in 3D with motion removed. Save-Data/2G connections are no longer forced to the still view; 3D still loads only after "Enter the Studio".

### Verification

- `git diff --check`, lint, typecheck, **356/356 Node tests** and the production build pass (`npm run build`).
- Chromium: `studio-immersive.spec.mjs` + `virtual-studio.spec.mjs` **33/33**.
- Firefox 157 and WebKit 27.2: all nine destinations at 1440 × 900 and 390 × 844, one persistent canvas, real service and `/contact` destinations, no page errors. Both specs pin `channel: "chromium"`, so these browsers ran a dedicated smoke script.
- WebKit on Windows upgrades plain-HTTP loopback subresources to HTTPS because of the production CSP `upgrade-insecure-requests` and HSTS headers. The local WebKit run strips those two headers in the harness only; production itself loads in the same WebKit build.

### Windows GPU measurements (headed Chromium 156, ANGLE Direct3D11, Intel Iris Xe)

Draw calls, triangles and per-frame JavaScript were counted by wrapping WebGL calls. Rendered frames are animation callbacks that actually issued draws (the canvas uses `frameloop="demand"`). Another agent's Firefox and Chromium test runs held the CPU at 100 % during these measurements, so absolute numbers are noisy.

| Canvas | Scenario | Rendered fps | Render interval median | JS per rendered frame | Draws / triangles |
| --- | --- | --- | --- | --- | --- |
| 944 × 670 | idle, ultra / high / medium | 58 / 41 / 30 (tier caps 60 / 45 / 30) | 16.7–33 ms | 2–3 ms | 116 / ~80–120k |
| 944 × 670 | first-person walk | 52 | 16.7 ms | 2.4 ms | 73 |
| 1440 × 708 | idle, any tier | 4–25 (time-varying) | 17–250 ms | 5–6 ms | 148 / 79–119k |

- JavaScript is not the bottleneck: ~6 ms per frame, with almost no long tasks. A trivial WebGL clear in the same browser held a 17 ms median (p95 83 ms) under the same contention.
- Time to interactive 3D: 3.9–9.3 s from "Enter the Studio" to scene-ready; 20–33 s from navigation to explore when the arrival film plays to the end.
- Known transition hitch (scheduled for Phase 4): three's `compile()` gathers lights with `traverseVisible`, and each `Deck` point light lives in a camera-height-toggled group. The first visit to each floor changes the light count and relinks 7–14 programs (one 117 ms hitch). Fixing it means either a permanent cost for two extra lights or pre-compiling each light configuration during warmup, so it is scheduled for the next milestone.

## Pre-release polish (2026-12-01)

Three small fixes, each reproduced first and then re-verified:

- **320 px walk controls under the header.** Open a room, then choose *View options → Free exploration*. The stage label, *Back to website*, *Exit walk mode* and the minimap ended up behind the fixed site header (scrollY 239). The handler's `scrollIntoView` lands correctly at y = 0. Walking then closes the room, the phone stage grows from 331 px to 570 px, and Chrome's scroll anchoring shifts the page by exactly that 239 px. `showStage(true)` is not a fix because its room-bar clamp resolves to the same 239 px. A `walkActive` effect now re-aligns the stage below the header two animation frames after the walk layout paints. It has no room-bar clamp. Regression: `studio-immersive.spec.mjs` › "320px: entering walk mode from an open room…", observed red before the fix.
- **Rooftop floor hotspot.** The shared deck slab (metalness .6, roughness .22) mirrored the harbour key lights as a blue-white hotspot near the camera. Only the roof slab is now matte (metalness .3, roughness .62). Level 1 is unchanged. Lights and light count are unchanged, so no extra program relinks.
- **Empty rooftop framing.** The rooftop shot moved from `[4, +2.65, 6.5] → [0, +.45, −10]` to `[1.6, +2.2, 2.2] → [0, +1, −10]`. The seating, console and harbour now fill the frame instead of bare deck. The hotspot label stays fully on-screen at 320 px.

Verification: `npm run build` (lint, typecheck, 356/356 Node tests, compile). Both studio specs ran sequentially: 34/34 tests pass. On this machine (≈1 GB free RAM) three needed reruns: two passed on rerun, and "initial phone landscape caps DPR…" passed in 5.3 min against its 180 s default cap. Those were environmental timeouts, not assertion failures. Rooftop and reception were captured at 1440 × 900 and 320 × 720.

## Reconciling release-only changes into `feat/immersive-sydney-studio`

The dirty development checkout does **not** contain these release-only deltas. Port them before further studio work:

1. `app/studio/StudioExperience.tsx`: in the room-panel effect, restore main's `showStage()` in place of the desktop `stage.scrollIntoView` (Release recovery). Also add the `walkActive` re-alignment effect directly after the `walkActive` declaration (Pre-release polish).
2. `app/studio/scene/HeadquartersDecks.tsx`: make the `Deck` slab material floor-dependent (`floor > 10` matte).
3. `app/studio/scene/StudioScene.tsx`: apply the new rooftop shot.
4. Tests: `tests/home-studio-feature.test.mjs` (four homepage rooms pinned to `areaLabels`) and the new 320 px walk test in `tests/e2e/studio-immersive.spec.mjs`.

Preferred route: after this release merges, rebase or merge `origin/main` into the development branch and resolve these files in favour of main's versions, keeping only the development branch's unrelated edits. Run `npm run build` and both studio specs afterwards.
