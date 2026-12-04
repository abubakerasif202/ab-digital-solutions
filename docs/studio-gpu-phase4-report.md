# Virtual Studio — Phase 4 GPU, memory lifecycle and rendering report

Branch `feat/studio-gpu-phase4`, from production `208dcee`. Prepared 4 December 2026. Not pushed, merged or deployed.
Logbook with every measurement and decision: `odd/tasks/studio-gpu-phase4.md`. Raw QA evidence (probe JSON, traces, heap
snapshots, screenshots) is kept outside Git in the task's QA directory and is not committed.

## 1. Test conditions

| Item | Value |
|---|---|
| Host | Intel Core i7-11390H, Intel Iris Xe (ANGLE, D3D11, 0x9A49) |
| Browser | Google Chrome 158.0.8127.108, headed, window 1440 × 900, DPR 1, drawing buffer 1424 × 708, Studio tier `high` |
| Node | 22.23.1 |
| Builds | `208dcee` (production) on port 3101 and the candidate on port 3100, both `next build` + `next start`, measured alternately on the same machine |
| Isolation | One browser at a time, one Playwright worker, analytics, contact and Vercel scripts fulfilled locally before navigation |

All A/B figures below are medians of matched runs with the range in brackets. Single runs are labelled as such.

## 2. Changes

| Commit | Change |
|---|---|
| `6522775` | Probe instrumentation holds contexts weakly; `PROBE_INSTRUMENT=0` control |
| `721f937` | Renderer lease: Studio-owned cached models/textures are released when the last Studio renderer unmounts; three-owned uniform textures lose only that renderer's listener; hotspot occlusion state per scene |
| `d3846d7` | Exit-path lifecycle test: failed load, retry, context loss, leaving mid-load |
| `7795283` | Web vitals: stable reporter, so client navigations no longer re-register every observer |
| `143dc91` | Structural Suspense guard for the renderer lease; exact expected-error assertion |
| `f8787b8`, `cb32eb6` | Probe blocks contact writes; probe saves progress after every re-entry snapshot and records the failing cycle |
| `cb904c2` | Web vitals attributed to the navigation they measured (`navigationURL`), not the route current at send time |
| `76072be` | Shader-completion poll without synchronous `gl.isProgram` calls |
| `517674d` | First-draw priming: each warm-up stage is drawn once during loading with its frustum culling off |

## 3. G1 — re-entry memory (met)

Root cause: three r185 `renderer.dispose()` never removes the per-renderer `dispose` listeners on cached textures,
geometries and materials, so every cached asset kept every previous renderer (and its detached canvas and Studio DOM)
alive. Upstream fixed textures and geometries in r187, which also removes `CubeUVReflectionMapping` used by the baked
lighting, so the upgrade was rejected in favour of a scoped release.

Matched A/B, 3 + 3 headed runs, 10 re-entries each, after forced GC:

| | `208dcee` | Candidate |
|---|---|---|
| DOM nodes | 1,293 → 5,226 (+437 per visit) | 833 flat |
| JS listeners | 1,952 → 2,798 (+94 per visit) | 1,867 flat |
| Reachable WebGL contexts | 2 → 11 | 1 every visit |
| JS heap | ~24.7 → 31.2 MB | 24.3 → 25.8 MB |
| Time to ready | 7,140 ms (6,797–7,520) | 7,213 ms (6,747–8,989) |

- 25-visit stress run (candidate): nodes 831 and listeners 1,858 flat, 1 context throughout, heap 24.0 → 26.4 MB, then
  25.5 MB at visits 24–25. A heap class diff of visits 3 → 10 (+2.5 MB) is 1.9 MB of V8 compiled code, 0.37 MB of
  element stores and small performance-timeline and DevTools buffers; application objects grew about 18 KB.
- Uninstrumented control (no page hooks): nodes 830, listeners 1,861, 1 context, heap 22.9 → 24.4 MB.
- One instrumented run timed out once waiting for warm-up during a re-entry. It did not reproduce in the rerun, the
  control or the 35 further visits of the stress run; the probe now keeps partial results and records the failing cycle.
- Repeated failed loads (5 per build, measured on the homepage): 1 reachable context throughout on both builds. Chrome's
  console keeps React's logged error, which holds the failed renderer's subtree (~217 nodes) until console entries are
  discarded; this is browser diagnostic retention and is bounded. Application logging is unchanged.
- Remaining known retention: React Three Fiber 9.8.2 keeps the last root in a module-level variable until the next
  visit (fixed upstream, unreleased). Bounded to one root.

## 4. Web vitals

- Before: every client navigation re-registered all web-vitals observers (window listeners 48 → 104 after three round
  trips) and sent duplicate `web_vital` beacons.
- Before: a metric finalised after a client navigation (for example CLS measured on `/services`, sent when leaving
  `/work`) was sent with the new route's path. Reproduced on both builds.
- After: one registration; each beacon carries the pathname of the navigation it measured, from the metric's own
  same-origin `navigationURL`, falling back to the current route only when the browser gives none. No visitor
  identifier was added.
- Historical `web_vital` records before this change contain duplicates and some misattributed paths. Beacons carry no
  metric id, so they cannot be deduplicated reliably; the records were left unchanged. Treat pre-release web-vitals
  aggregates by route as approximate.

## 5. G2 — first-entry stalls (improved, not met)

Attribution (Chrome traces with GPU-process categories, sampling CPU profile, probe frame records):

- **Before ready:** the shader-completion poll called `gl.isProgram` for every program on every frame. Each call is a
  synchronous round trip that waits for the GPU process to finish all queued work, including the compiles being polled:
  about 5,300 calls (candidate) / 6,000 (`208dcee`) per first entry, 1.8–2.5 s of main-thread blocking, single stalls
  up to 342 ms. Fixed in `76072be` (disposal is detected from `renderer.info.programs` membership).
- **After ready:** the 6 s after ready on these runs is the arrival film. The main thread had no task over 200 ms; the
  GPU process was busy about 4.6 of 6 s. The slow frames were first draws of content entering the arrival camera
  (one frame: 94 first draws, 125 texture calls, 1.7 MB of buffers, `D3DCompile` 166 ms in the GPU process), because
  `renderer.compile` links programs but neither uploads resources nor triggers ANGLE's draw-time shader variants.
  Fixed in `517674d`.

Arrival window (6 s after ready), untraced, 4 runs each, medians:

| | `208dcee` | `76072be` | `517674d` |
|---|---|---|---|
| Time to ready | 6,520 ms | 6,592 ms | 6,951 ms |
| p99 frame | 300 ms | 175 ms | 125 ms |
| Frames over 100 ms | 14 | 9 | 5 |
| Frames delivered | 154 | 201 | 250 |

Trace of `517674d` against `76072be`, 6 s after ready, single run each: GPU `D3DCompile` 166 ms → 0; GPU flushes over
100 ms 17 → 5; main-thread tasks over 50 ms 2 → 0.

Settle window (probe: intro skipped, 4 s after ready), `76072be` vs `208dcee`, 2 × 3 runs: one frame over 50 ms per run
on both builds (slowest 155–496 ms vs 274–333 ms), each a first-draw frame; room tour 0 frames over 50 ms and 0
program links on all runs. The settle-window probe of `517674d` was interrupted when the machine ran out of memory and
has not been repeated.

**Verdict:** "no task > 200 ms" is met in the arrival window measured. "Idle p99 < 100 ms" is not met: 125 ms median.
Readiness rose about 360 ms with priming, within the run-to-run range (6.4–7.6 s) but not yet confirmed by a matched
interleaved run. No quality setting, scene feature or readiness signal was changed.

## 6. Visual parity

**Performed 2026-12-04, software rendering only.** `b178626` (before priming) against `ee27782` (main, with `76072be`
and `517674d`), same action sequence on both builds (`parity.mjs`: reduced motion, so the scene clock is frozen and frames
are deterministic):

| Viewport | Poses | Result |
|---|---|---|
| Desktop 1440 × 900, DPR 1 | ready + reception, portfolio, services, development, automation, marketing, creative, roof, consultation | pixel-identical (0 changed pixels, max diff 0) |
| Tablet 768 × 1024, touch | ready + reception, portfolio, services | pixel-identical |
| Mobile 390 × 844, touch | ready + reception, portfolio, services | pixel-identical |

Conditions: headless Chromium with SwiftShader, quality tier `low`, DPR 1. Not covered: high/ultra tiers, hardware GPU,
motion enabled, re-entry, context loss and landscape. The only console errors were local `/_vercel/speed-insights` 404s,
which do not occur on Vercel.

## 7. Verification

| Check | Result |
|---|---|
| `node --version` | v22.23.1 |
| `npm run build` (lint, typecheck, 438 Node tests, `next build`) on `92edc59` | pass, 438/438 |
| `npm audit --omit=dev --audit-level=high` | 0 vulnerabilities |
| Studio browser specs (`virtual-studio`, `studio-reentry-lifecycle`), 1 worker, on `76072be` | 32 passed |
| Earlier suites on the lifecycle fix (studio-immersive, virtual-studio, studio-sound, production-contracts, contact-form-a11y, enquiry-offer) | 54 passed |
| `web-vitals-listeners`, `web-vitals-attribution` | pass (attribution ×3) |
| Studio browser specs on `517674d` | **not run** (memory); see 2026-12-04 row |
| Visual parity | see §6 (2026-12-04, software) |
| Independent review of the final diff | lifecycle changes reviewed (no blockers); `76072be` and `517674d` reviewed 2026-12-04 (below) |
| 2026-12-04, cloud container, Node v22.23.5, `ee27782`: lint, typecheck, Node tests, `next build` | pass, 438/438 |
| 2026-12-04, Studio specs (`virtual-studio`, `studio-reentry-lifecycle`, `studio-immersive`, `studio-sound`), SwiftShader | 40 passed (12.9 min) |

Review notes, 2026-12-04:

- `76072be` (`shader-warmup.ts`): membership in `renderer.info.programs` replaces `gl.isProgram`. three reassigns
  `info.programs` in `initGLContext` on context restore, so a reference captured before a loss would go stale; the
  `isContextLost()` check that runs first covers this. Low risk; keep the order if the code is touched. The per-frame
  `includes` scan is O(n²) over a few dozen programs, which is negligible.
- `517674d` (`draw-warmup.ts`): turns off `frustumCulled` on the stage subtree, renders once and restores culling in
  `finally`. The extra render runs outside the R3F loop and redraws earlier stages. There is no `onBeforeRender`,
  Reflector, CubeCamera or EffectComposer in `app/studio`, so the extra render has no side effects. No blockers.

## 8. Backlog status

| # | Status |
|---|---|
| G1 Re-entry growth | Met (§3) |
| G2 First-entry long tasks | Improved; p99 target not met (§5) |
| G3 Progressive warm-up | Partly done: resources and first draws now happen per stage before ready (`517674d`); compile is GPU-bound and already parallel |
| G4 Draw calls | Deferred: tour shows 0 frames over 50 ms; no evidence that draw count limits frame time on the test device |
| G5 Geometry complexity | Deferred: no evidence collected |
| G6 Shadows | Deferred: no evidence collected |
| G7 Post-processing | Deferred: no pass identified |
| G8 Animation loops | Deferred: no evidence collected |
| G9 Device pixel ratio | Deferred: measured only at DPR 1 |
| G10 Asset lifecycle | Met for renderers and Studio caches (§3); R3F's single retained root remains until an upstream release |

## 9. Phase 4 status and Phase 4.1 readiness (2026-12-04)

Closed with software evidence: visual parity (§6), Studio browser specs on `517674d`, review of `76072be` and `517674d`.

Still open, and needing real GPU hardware (Codespaces and the cloud container render with SwiftShader, which is not GPU
evidence):

1. G2 idle p99 < 100 ms (125 ms median on Iris Xe). Repeat the arrival and settle probes of `517674d` on the owner's
   laptop or the approved AWS g6.2xlarge (NVIDIA L4), interleaving builds to confirm the ~360 ms readiness change.
2. Parity at high and ultra tiers and at DPR > 1.
3. G4–G9 evidence collection, which needs a real GPU frame-time profile.

Phase 4.1 can start on the tooling side now (the Codespace has Node 22, Playwright and both agents). GPU validation
waits on hardware: AWS quota approval for the pilot (case 179639252100950) was not verifiable from the agent session, and
nothing has been launched.

