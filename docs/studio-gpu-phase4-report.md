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
| (pending) | First-draw priming per warm-up stage |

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

## 5. G2 — first-entry stalls

FILL

## 6. Visual parity

FILL

## 7. Verification

FILL

## 8. Backlog status

FILL
