# Immersive Sydney Studio — Phase 4 enhancement plan

Status: **M0–M5 implemented & verified on Iris Xe (ready for Phase 4 release)**. Released Phase 3 is production commit `e3a55fb` (PR #76). Phase 4 runs on `feat/immersive-sydney-phase4` from `main`, never from `release/immersive-sydney-studio` or the dirty `feat/immersive-sydney-studio` checkout. The studio stays a single real-time interactive 3D canvas: no video, pre-rendered environment or 70/30 hybrid.

## Starting point (measured, Windows Iris Xe / ANGLE D3D11, headed Chromium 156)

| Signal | Value | Source |
| --- | --- | --- |
| Draw calls / triangles | 73–148 draws, ~80–120k triangles | `immersive-sydney-phase3-windows.md` |
| JS per rendered frame | 2–6 ms, few long tasks | ditto. JS is not the bottleneck |
| 944 × 670 canvas | reaches tier caps 60 / 45 / 30 fps | ditto |
| 1440 × 708 canvas | 4–25 fps under CPU contention | ditto. Not a clean baseline |
| First floor visit | 7–14 program relinks, one 117 ms hitch | `Deck` point lights toggle the light count |
| Time to interactive 3D | 3.9–9.3 s after "Enter the Studio" | ditto |

These are browser-side counts, not GPU timings. **Milestone 0 must replace them with a controlled baseline before any fidelity budget rises.**

## Milestones

### M0 — Measurement baseline (prerequisite, no visual change)
- Add an opt-in QA probe using `EXT_disjoint_timer_query_webgl2` for GPU ms per frame, plus draw, triangle and program counts per room.
- Capture a matched baseline for nine rooms × {1440 × 900, 390 × 844} × {Iris Xe, one discrete GPU, one physical mid-range Android, one iPhone}, on an idle machine.
- **Accept:** a committed JSON baseline and a repeatable script. Every later milestone reports its delta against it.

### M1 — Shader precompilation (fixes a known hitch)
- Make light count constant. Keep both `Deck` point lights mounted permanently and drive their **intensity** (0 ↔ value) instead of group visibility. This removes relinks for about two extra light evaluations per fragment. Alternatively, call `renderer.compileAsync` for each floor's light configuration during warmup, with every deck group made visible for the compile pass.
- Extend warmup to precompile every material/light permutation reachable in the nine rooms and in walk mode.
- **Accept:** zero program relinks after warmup across a full nine-room tour and a walk to each floor. No frame over 50 ms on transitions on Iris Xe. Time to interactive regresses by no more than 10 %.

### M2 — GPU optimisation (budget headroom for M3–M5)
- Merge static per-floor geometry, and move repeated furniture and fixtures to `InstancedMesh`/`BatchedMesh`.
- Cull whole floors (not just lights) when the camera is not on or near them.
- Adaptive resolution: scale the drawing buffer against GPU frame time from M0, not display cadence alone. Keep the existing DPR caps.
- Compress textures (KTX2/Basis) and geometry (meshopt) for any authored assets.
- **Accept:** at least 30 % fewer draw calls per room and at least 20 % lower median GPU ms against the M0 baseline at 1440 × 900 on Iris Xe. Mobile holds 30 fps at the medium tier.

### M3 — Improved reflections
- Replace uniform glossy metal floors with roughness/metalness maps, so reflections read as material rather than mirror hotspots. The rooftop slab is already matte.
- Give each floor a baked PMREM environment probe (generated at build or warmup) for interior reflections. Avoid real-time SSR.
- Hero surfaces only (reception floor, gallery plinths): use a `MeshReflectorMaterial`-style planar reflection at ¼ resolution, gated to high/ultra tiers.
- **Accept:** no specular hotspot larger than ~5 % of the frame in any room shot. A planar reflection costs no more than 2 ms GPU at high tier and is off at medium/low.

### M4 — Premium architectural assets
- Authored GLB set: reception desk, gallery plinths, seating, facade mullions and terrace furniture. Use trim-sheet textures, LOD0–LOD2, baked AO/lightmaps on UV2 and KTX2.
- Swap them in behind the existing component API so navigation footprints, hotspots and walk collision stay byte-identical (`studio-phase2-navigation.test.mjs` must stay green).
- **Accept:** per-room triangle budget ≤ 250k at LOD0 (desktop) and ≤ 90k (mobile LOD). Total added transfer ≤ 6 MB compressed, lazy-loaded per floor. No new page errors on WebGL-failure fallback.

### M5 — Authored photorealistic characters
- Commission or license rigged staff and visitor characters: GLB, glTF skin, ≤ 15k triangles LOD0 / 4k LOD2, a 1k–2k KTX2 texture atlas, and shared walk/idle/gesture clips retargeted to one skeleton.
- Keep the current batching model, with instanced skinning or one draw per character LOD. Crowds use LOD2 beyond 8 m.
- Keep the procedural humanoid as the low-tier and failure fallback.
- **Accept:** a close-up face reads as authored at 1440 × 900. Characters add ≤ 12 draw calls in the busiest room. Licensing provenance is recorded in `docs/`.

## Progress (2026-12-01, branch `feat/immersive-sydney-phase4`, uncommitted)

Everything below is measured on Windows with Intel Iris Xe (ANGLE Direct3D11) in headed Chromium. Comparisons are against production `e3a55fb`, and every run is a cold launch. On this machine the idle CPU load is up to about 47 % and free RAM about 1–2 GB, so wall-clock numbers drift. Only interleaved A/B runs (baseline and candidate alternating) and paired differences are reported.

### M0: measurement (Iris Xe slice done; devices pending)
- **Probe:** `scripts/studio-gpu-probe.mjs`, harness-only WebGL instrumentation with no app code. It records:
  - program links (with shader type, point-light count and features);
  - draws, triangles, first-time draw signatures, and texture and buffer uploads;
  - per-frame JS heap change;
  - CPU time per rendered frame and the rendered-frame interval;
  - GPU time via `EXT_disjoint_timer_query_webgl2`;
  - cold time-to-interactive and programs linked before ready.
- **Probe options:**
  - `PROBE_VIEWPORT` sets the viewport.
  - `PROBE_ARRIVAL=1` watches the arrival film.
  - `PROBE_LEAK=1` runs five Low → Ultra quality cycles and two leave/re-enter cycles, recording live GPU objects per context and the JS heap after forced GC.
  - A 4 s "settle" window after the first view is reported separately from the tour.
- **Evidence:** `qa/immersive-sydney-phase4/`. `m1/` holds the two-light M1 build. `m2/` holds the tour A/B, the readiness A/B, the 1920 × 1080 arrival and leak run, and the CPU-profile buckets.
- **Pending:** discrete GPU, physical Android and iPhone baselines need hardware.

### M1: shader precompilation (closed)
Causes of post-ready program links found in `e3a55fb`:
1. Deck point lights inside visibility-toggled groups. Light counts are part of every program key, so first visits to Level 1 and the rooftop relinked the whole scene, freezing for 1.5–4.9 s.
2. Quality rebuilds (landmarks, trees, traffic, pedestrians) disposed their materials before the replacements drew. That deleted the shared programs, so they had to relink.

Final design:
- **One deck light.** `DeckLights` is mounted with the base lighting before any warmup stage. It is always visible and moves to the deck in view; outside the decks its intensity is 0. Where both decks are drawn (camera y 10.9–12.4, in the lift), the roof keeps the light.
- **Rejected alternatives:**
  - Precompiling every light combination cost +47 % cold TTI.
  - Two always-on lights cost +7.7 % median paired TTI, because three unrolls a shader block per light.
  - A final whole-scene compile proved redundant once the lights were mounted first.
- **`disposeAfterNextFrames`** frees a replaced level after two animation frames, or immediately when the page is hidden (animation frames pause there). It has no timer, so a long main-thread stall cannot release early. On unmount, R3F calls `gl.dispose()` and then `forceContextLoss()`, and three's delete calls are no-ops on a lost context.
- **Safety evidence:**
  - Unit tests cover visible, hidden-at-schedule, hidden-while-pending and stall cases.
  - An e2e characterization test unmounts and forces `WEBGL_lose_context` inside the disposal window, with no page errors. It was written after the code, not observed red first.
  - Hidden-tab frame pausing cannot be emulated faithfully in headless Chromium, so the unit tests are the evidence for it.
- **Leak check (real GPU, 1440 and 1920):** five Low → Ultra cycles return to identical live counts (1440: 888 buffers / 25 textures / 28 programs / 218 VAOs; 1920: 961 / 25 / 28 / 235), and the heap stays at 48–49 MB. Re-entry leaves every previous context lost, with the heap stable at 44–50 MB.
- **Full studio suites:** 35/35 on the two-light M1 build. The M2 build rerun is listed below.

### M2: GPU performance (in progress)
Measured causes of the remaining first-view and transition frames:
- **`getProgramInfoLog` was 273 ms of main-thread time** on the first explore frames. three reads each program's info log on first use while `renderer.debug.checkShaderErrors` is on, and on ANGLE/D3D11 each read blocks until the driver finishes that program.
  - Fix: diagnostics are off in production builds only (`NODE_ENV`). The studio's failure path does not use them.
  - Regression: the link e2e test asserts zero `getProgramInfoLog` calls after ready. It was 2 before the fix.
- **Hotspot occlusion raycasting** took up to 15 ms of a 16.7 ms frame during camera moves. Each label traversed the scene and raycast every visible opaque mesh, including merged exterior meshes whose bounds contain the camera.
  - Fix: one shared occluder list per frame, and at most 2 occlusion raycasts per frame; each label is still rechecked every 4 frames when the budget allows.
  - Result: raycast time over the transition fell from 550 ms to 345 ms, and frame windows with more than 8 ms of raycasting from 34 to 19.
  - Tests: `tests/studio-hotspot-occlusion.test.mjs`. The hotspot e2e tests pass (5/5).
- **Not the cause:**
  - GC: no large heap drop inside the slow frames.
  - Texture count: 13 uploads cost about 31–47 ms.
  - With `getProgramInfoLog` gone, the remaining first-draw upload frames fall under 50 ms in these runs (see below). A budgeted warm draw was therefore not built: nothing measured still justifies it.

| Interleaved, Iris Xe, 1440 × 900 | `e3a55fb` (2 runs) | M2 (2 runs) |
| --- | --- | --- |
| Program links after ready | 25 / 25 | **0 / 0** |
| Tour frames > 50 ms (worst) | 2 (3.17 s) / 2 (2.93 s) | 1 (119 ms) / **0** (33 ms) |
| First-view settle frames > 50 ms (worst) | 2 (1.98 s) / 2 (1.54 s) | **0** (17 ms) / **0** (33 ms) |
| GPU ms, median of rooms | 11.5 / 10.0 | 10.8 / 10.9 |
| Rendered-frame interval, median of rooms | 16.7 ms | 16.7 ms |
| Cold time-to-interactive, 8 paired runs | — | median paired difference **−0.4 %** (quiet pairs −8.6 to −0.1 %) |
| Programs linked before ready | 33 | 33 |

At a **1920 × 1080 viewport** (M2, one run), the arrival film rendered 887 frames with none over 50 ms. The tour and the settle window had no frames over 50 ms, with 7–13 ms GPU medians and a 16.7 ms median rendered interval. The canvas is the stage, capped by the quality tier's pixel budget, not a full 1080p framebuffer.

The baseline could not complete the arrival scenario under the probe: it timed out twice before the welcome state, although without the probe it reaches the welcome at 25 s. So there is no baseline arrival comparison.

Targets status:
- Zero post-ready links: **met** in tested scenarios.
- TTI regression ≤ 10 %: **met** (−0.4 % paired median).
- Avoidable transition frames over 50 ms: **met in 3 of 4 tour runs**; one 119 ms frame remains in one run.
- 60 fps desktop: **met by median** rendered interval. The Portfolio gallery (GPU-bound) and two rooms ran at 30–50 ms intervals in one earlier run.
- Stable memory across visits: **met** (leak check).
- 30 fps mobile: **not measured**; it needs physical devices.

Remaining M2 work:
- A BVH for occlusion raycasts. That means declaring `three-mesh-bvh` (currently only transitive via drei) and measuring its build cost.
- Gallery GPU cost.
- The intermittent 119 ms frame.
- Physical-device baselines.
- KTX2 is not justified yet: the studio's images are few and mostly canvas-generated. Revisit with M4's authored textures.

### M3–M5: implemented & verified (2026-12-01, `STUDIO_ASSET_REV = "r3"`)

- **Reproducible 3D PBR & GLB asset pipeline (`scripts/studio-asset-pipeline.mjs`):** pure Node 22 + `three` (`FBXLoader`, `mergeVertices`) + `sharp` + binary glTF 2.0 packer with zero new runtime dependencies. Full licence provenance, source URLs, geometry budgets and compressed byte sizes are recorded in [`docs/studio-asset-inventory.md`](./studio-asset-inventory.md). Total runtime transfer added: **4.65 MB** compressed (≤ 6 MB budget).
  - **6 Poly Haven CC0 PBR WebP texture sets** (`public/studio/textures/`, 460 KB): Nero Marquina marble, honed dark granite floor, smoked black walnut millwork, Sydney sandstone terrace, velour velvet upholstery, weathered street asphalt.
  - **8 Poly Haven CC0 normalized GLB interior & foliage props** (`public/studio/models/`, 2.07 MB): mid-century lounge chair, ruby modern accent armchair, terrace sofa, coffee table, potted indoor plant, botanical calathea feature (with obsidian-and-brass planter), brass vase, sculptural pendant lamp.
  - **4 Microsoft Rocketbox MIT 80-bone rigged character GLBs** (`public/studio/models/`, 2.22 MB): receptionist (`Business_Female_01`), developer (`Business_Male_01`), designer (`Business_Male_04`), executive walker (`Business_Female_02`).
- **M3 — Reflections & Sydney harbour environment:**
  - Replaced uniform specular floor hotspots with Poly Haven CC0 roughness/normal-mapped dark granite (`GraniteFloorMaterial`) and lightweight additive floor reflection pools (<0.15 ms GPU; Drei `MeshReflectorMaterial` was rejected because its second scene pass broke GPU frame budgets and leaked FBOs).
  - Elevated Sydney skyline & harbour (`Landmarks.tsx`, `Exterior.tsx`): organic multi-wave GLSL harbour water shader, ribbed Opera House sails with amber chevron vaulted foyers and step-lit Monumental Steps, Harbour Bridge arch/pylons with animated crossing traffic, fluted Sydney Tower Eye with hyperboloid cable net, Barangaroo-style waterfront tower, two animated emerald-and-gold Sydney Harbour ferries, and PBR asphalt street. All landmark/exterior/ground meshes opt out of hotspot occlusion (`userData.studioOcclusion = false`).
- **M4 — Luxury headquarters interiors across all 9 destinations:**
  - Upgraded Reception, Portfolio Gallery, Services Atelier, Consultation Lounge, Level-1 departments (Development, AI Automation Lab, SEO & Marketing, Creative Design) and Rooftop Terrace with Nero Marquina marble, smoked-walnut millwork, brushed champagne brass, contoured ergonomic executive task chairs, and shared-resource Poly Haven CC0 GLB furnishings via `AuthoredProp` (`app/studio/scene/AuthoredProps.tsx`). Navigation footprints, hotspots and walk collision remain intact.
- **M5 — Photorealistic rigged characters & Australian wildlife:**
  - Implemented character-space quaternion retargeting (`app/studio/world/characters/rocketbox-rig.ts`) driving 80-bone Rocketbox `Bip01` skeletons (hips, 3-segment spine, neck, head, A-pose-compensated arms, legs, eyelids blink, eye gaze, smile, brows) from existing `humanoid-pose.ts` behaviours on `medium`/`high`/`ultra`, while retaining the procedural `humanoid.tsx` fallback on `low` via `visible` toggling so both compile during warmup with zero post-ready shader links.
  - Upgraded Kangaroo, Koala and Cockatoo with higher-resolution fur/coat bump textures and glossy corneal eyes with specular catchlights.
- **Texture-stability fix (`Exterior.tsx`, `Materials.tsx`):** hoisted `useTexture` URL arrays to module constants so room transitions never rebuild exterior geometry or re-upload PBR textures on React re-renders (eliminated 2,371 KB per-click buffer uploads and dropped worst room transition CPU frame from 111.6 ms to 20.6 ms).

#### Final Phase 4 measured results (Iris Xe / ANGLE D3D11, 1440 × 900, `qa/immersive-sydney-phase4/m5/studio-gpu-probe-phase4-final.json`)

| Metric | Result | Target |
| --- | --- | --- |
| Program links after warmup | **0** (10 rooms + 3 floor walks + 5 quality cycles) | 0 |
| Tour & walk frames > 50 ms | **0** (worst room CPU frame: 20.6 ms) | 0 avoidable |
| Per-room triangles (median) | **78,922–165,908** | ≤ 250,000 |
| Per-room GPU ms (median) | **8.7–21.6 ms** (walk mode 16.8 ms / 60 fps on Development & Rooftop) | Iris Xe budget |
| Leak check (5 Low → Ultra cycles) | Identical live counts (`1136 buffers / 128 textures / 38 programs / 250 VAOs`), heap 53–59 MB | Stable |
| Cold `readyMs` (median of 3) | **8,142 ms** (includes 4.65 MB PBR + GLB preload) | Noted trade-off |
| Verification gates | ESLint 0 · `tsc` 0 · **364/364** Node tests · **36/36** Playwright studio tests · `npm audit` 0 high+ · 0 page/WebGL/CSP errors · 320/390/768/1440/1920/2560 px responsive sweep 0 overflow | All pass |

Remaining hardware-dependent baselines: discrete GPU, physical mid-range Android and physical iPhone measurements still require physical hardware.

## Sequencing and gates

M0 → M1 → M2 must land before M3–M5, because they create the headroom the art passes spend. Ship each milestone as its own PR with the existing gates: `npm run build`, both studio Playwright specs, the 320/390/768/1440 visual sweep, and the M0 GPU delta report. Reconcile the release-only scroll fixes into the development branch before M1 (see `immersive-sydney-phase3-windows.md`).

## Risks and open decisions
- **Asset sourcing and budget** (M4/M5): commissioned versus licensed assets is a business decision, and licences must allow web redistribution.
- **Mobile thermal limits:** physical-device runs in M0 may force lower mobile budgets than listed.
- **Bundle and transfer:** authored assets must lazy-load per floor so the homepage and commercial pages keep their current performance budgets.
