# Immersive Sydney Studio — Phase 4
Branch: feat/immersive-sydney-phase4 (from origin/main e3a55fb, worktree immersive-sydney-release) · Delivery: ask-on-risk · Runner: node --test + Playwright (Chromium)
No commits, push or PR without explicit user approval (repo rule). Plan: docs/immersive-sydney-phase4-plan.md.

## Specs
- S1 — From the release request: "After the production release is verified, prepare the Phase 4 enhancement plan covering authored photorealistic characters, premium architectural assets, shader precompilation, improved reflections and GPU optimisation. Keep Phase 4 implementation separate from this release."
- S2 — "The AB Web Studio virtual studio must remain 100% immersive real-time interactive 3D."
- S3 — M0 measurement baseline (this pass: the Windows Iris Xe slice only). Provide a repeatable probe for program links, draw and triangle counts, CPU frame intervals, and GPU ms when `EXT_disjoint_timer_query_webgl2` is available, across the nine rooms. Physical-device and discrete-GPU baselines are **pending**: they need hardware.
- S4 — M1 shader precompilation. Plan acceptance: "zero program relinks after warmup across a full nine-room tour and a walk to each floor. No frame over 50 ms on transitions on Iris Xe. Time to interactive regresses by no more than 10 %."
- Assumption: M2–M5 are out of this pass. M4/M5 need a user decision on asset sourcing.
- S5 — The 2026-12-01 continuation request asks for:
  - M1 verification;
  - M2 GPU performance engineering ("Do not simply shift every expensive operation into the loading screen.");
  - then M3–M5 "when their performance and asset prerequisites are satisfied".
  It also says: "Do not purchase assets without approval." and "Do not commit, push, merge or deploy Phase 4 without explicit approval."
- S6 — Targets, quoted from the request: "Zero unexpected shader program links after readiness. Cold time-to-interactive regression no greater than 10%. Elimination of avoidable transition frames above 50 ms. Smooth navigation at 1920 × 1080 where hardware permits. Stable memory consumption across repeated room visits. 60 FPS desktop target. 30 FPS mobile target."

## Tasks
| ID | Specs | Route | Status | Evidence |
| --- | --- | --- | --- | --- |
| T1 | S3 | inline | done (Iris Xe slice); devices pending | `scripts/studio-gpu-probe.mjs`; `qa/immersive-sydney-phase4/` |
| T2 | S4 | inline | done | e2e RED 16 links (floor), 11 (quality) and 2 info-log reads → GREEN 0; TTI −0.4 % paired; leak check stable |
| T3 | S1–S4 | inline | done | build 364/364; M2 & M5 full studio Playwright suites 36/36; docs updated |
| T4 | S5–S6 | inline | done | M2 closed + `useTexture` ref-stability fix: 0 links, **0 tour/walk frames > 50 ms** (max room CPU 20.6 ms) |
| T5 | S5 | inline | done | M3 reflections & Sydney harbour/skyline transformation (Poly Haven CC0 PBR, water shader, landmarks, ferries) |
| T6 | S5 | inline | done | M4 luxury interiors (8 Poly Haven CC0 GLBs, 4.65 MB total) + M5 Rocketbox MIT 80-bone rigged characters & wildlife (`docs/studio-asset-inventory.md`) |

## Log
- L1 (2026-12-01, user): "start 4"
- L2: Starting with M0 + M1, per the plan's sequencing (M0 → M1 → M2 before the art passes).
- L3: The baseline inventory found two link causes: deck lights in toggled groups, and quality rebuilds disposing materials early. Worst frames reached 4–4.9 s.
- L4: Precompiling every deck-light combination gave 0 links but +47 % cold TTI (5.85 → 8.59 s). That approach was rejected.
- L5: Final approach:
  - `DeckLights` are mounted before warmup with intensity gating.
  - `disposeAfterNextFrames` in Landmarks, Exterior, Traffic and Pedestrians.
  - The last warmup stage compiles the whole scene.
  - Result: 0 links, programs before ready 33 = baseline, and visual parity at Level 1 and the rooftop (1440).
- L6: Remaining frames over 50 ms are first-draw uploads, so they move to M2. One unattributed 591 ms frame occurred in 1 of 2 runs.
- L7: One unidentified `TypeError` in the Node suite during a build run did not reproduce in four later full runs.
- L8 (2026-12-01, user): continuation request "CONTINUE PHASE 4: GPU OPTIMISATION AND PREMIUM 3D ASSETS". S5 and S6 above quote it.
- L9: M1 closed.
  - Full suites 35/35.
  - The disposal fallback is now visibility-based instead of a 1 s timer, because the timer could race long frames.
  - Leak cycles are stable.
  - The deck lights were reduced to one moving light and the final whole-scene compile was removed. Two lights cost +7.7 % TTI; one light costs −0.4 % paired.
- L10: M2 diagnosis:
  - `getProgramInfoLog` took 273 ms (fixed: diagnostics off in production).
  - Occlusion raycasting took up to 15 ms per frame (budgeted).
  - A warm draw was not built because no measured need remained.
  - The baseline arrival scenario times out under the probe harness only.
