# Virtual Studio — GPU performance investigation and optimisation backlog

Prepared 4 December 2026. This is a **separate workstream**: no Studio code changes on `feat/commercial-growth-phase-3`. The Studio stays 100% immersive 3D. No item below removes the Sydney environment, wildlife, pedestrians, lighting, cinematic quality or interactive departments. Every change must keep visual parity, checked with before/after screenshots at the same camera poses.

## 1. What was measured

Headed (real GPU) Chrome against production `/studio`, 4 December 2026 03:23 UTC, one window, analytics and contact blocked before navigation. Script: Phase 2 scratch `studio-frames.mjs` (rAF interval sampler + CDP `Performance.getMetrics` after forced GC).

| Item | Value |
|---|---|
| Host | Intel Core i7-11390H (8 logical), Intel Iris Xe Graphics, driver 32.0.101.7088 |
| Display | 1920 × 1080 at 59 Hz; Chrome window 1440 × 900 |
| Browser | Google Chrome 158.0.8127.108 (installed binary; version read from the executable on the same day) |
| Not recorded | WebGL renderer string (`WEBGL_debug_renderer_info`), device pixel ratio and the Studio's chosen quality tier. They must be captured in the next run (§3). Without them, these figures cannot be tied to the ANGLE backend actually used |
| Calibration (blank animated page) | 60 fps, p99 17 ms: the window was visible and not throttled |
| Enter → ready | entered 700 ms, intro skipped and ready at 765 ms after navigation start |
| First-entry idle (6 s, 3 s after ready) | **31.9 fps**, p50 16.7 ms, p95 100 ms, **p99 617 ms**, 16 frames > 50 ms |
| Moving through all nine departments | 48 fps, p50 16.7 ms, p95 33 ms, p99 67 ms, 25 frames > 50 ms |
| JS heap after GC | 15.4 MB at start → 23.5 MB after visiting rooms → **60.2 MB after two leave-and-re-enter cycles** |
| DOM nodes | 804 → 832 → **3,479** after re-entry |
| JS event listeners | 1,826 → 2,413 → **6,852** after re-entry |
| Canvases after re-entry | 1 (no duplicate canvas) |
| Page errors | none |

### How to read these numbers

- The Canvas uses `frameloop={visible ? "demand" : "never"}` (`app/studio/scene/StudioScene.tsx:423`). The probe samples **browser `requestAnimationFrame` intervals**, which tick at display rate whenever the main thread is free. A 617 ms p99 at idle therefore means **main-thread blocking** in the seconds after "ready" (most likely shader compilation, texture upload or deferred scene construction), not a slow steady-state render. The p50 of 16.7 ms says most frames were on time.
- One run, one machine: no variance estimate. Treat these as signals for investigation, not as a benchmark.
- **No memory leak is established.** The heap was sampled after forced GC, but two re-entries cannot separate a one-off cache (shader programs, decoded textures, React Three Fiber stores) from linear growth. The node and listener growth (×4.3 and ×3.8) is the stronger signal, because the Studio unmounts on leaving; it needs a 5–10 cycle test before any conclusion.
- Earlier SwiftShader (software) measurements in CI must never be quoted as hardware performance.

## 2. Existing mitigations (already in the code — measure before changing)

- Tiered device pixel ratio chosen from canvas size, device tier, software-renderer detection and `devicePixelRatio` (`StudioScene.tsx:399–404`).
- On-demand frame loop and no rendering when hidden (`StudioScene.tsx:423`).
- Cancellable shader warm-up through `renderer.compile` (`app/studio/scene/shader-warmup.ts`).
- Deferred disposal of GPU resources (`app/studio/world/deferred-dispose.ts`), shared block resources (`scene/block-resources.ts`).
- `antialias: false`, `powerPreference` by device class.

## 3. Measurement plan (do first; repeatable)

Run on the same host with nothing else heavy running (no build, no dev server, no Lighthouse), Chrome headed, window visible, plugged in, analytics and contact blocked before navigation.

1. Extend the probe to record: `WEBGL_debug_renderer_info` vendor/renderer, `navigator.userAgent`, `devicePixelRatio`, canvas drawing-buffer size, the Studio's chosen tier, `renderer.info` (calls, triangles, geometries, textures, programs) at start, after rooms and after each re-entry.
2. Three repetitions per condition; report median and range.
3. Conditions: 1440 × 900 at DPR 1; 1920 × 1080 at DPR 1; DPR 2 emulation; a mid-range Android phone over remote debugging if one is available.
4. Re-entry: 10 leave/enter cycles, recording heap, nodes, listeners, `renderer.info.memory` and `renderer.info.programs.length` after each cycle. Linear growth after cycle 2 = leak to fix; a plateau = cache to document.
5. A Performance trace of first entry (`performance_start_trace`) to attribute the long tasks to shader compile, texture upload (`texImage2D`), geometry build or React commit.
6. GPU memory: only where genuinely observable (Chrome task manager "GPU memory" column, or `chrome://gpu`). Do not estimate it.

## 4. Backlog (ordered by expected value; each needs its own branch, before/after evidence and visual parity)

| # | Item | Hypothesis to confirm | Success measure |
|---|---|---|---|
| G1 | Re-entry growth | Listeners/nodes from the Studio UI (room navigation, overlays) or R3F event handlers are not removed on unmount; or a module-level store retains scene objects | Nodes and listeners return to within 10% of first entry after 10 cycles; heap plateaus |
| G2 | First-entry long tasks | Shaders for materials not covered by the warm-up compile on first view; textures upload synchronously on first sight | Idle p99 < 100 ms in the 6 s after ready; no task > 200 ms |
| G3 | Progressive warm-up | Spread `renderer.compile` and texture `initTexture` across idle callbacks during the intro, before "ready" | Same visuals; long tasks moved before the intro ends |
| G4 | Draw calls | Repeated props (pedestrians, foliage, furniture, windows) may not be instanced or merged | `renderer.info.render.calls` reduced without visible change |
| G5 | Geometry complexity | High-poly assets visible only at distance | Level-of-detail meshes at distance; triangles reduced, silhouettes unchanged |
| G6 | Shadows | Shadow maps may re-render every frame for static geometry | Static shadow maps baked or updated only when lights move |
| G7 | Post-processing | Confirm which passes run (none found by name in a scan; verify) and their per-frame cost | Cost recorded; no pass removed unless invisible |
| G8 | Animation loops | Wildlife, pedestrians and traffic call `invalidate()` continuously, so the demand loop effectively runs at display rate | Animation update rate decoupled for off-screen actors; visible motion unchanged |
| G9 | Device pixel ratio | Confirm the chosen DPR per tier on real devices; consider a frame-time-driven adaptive DPR within the existing tier bounds | Stable frame time on DPR-2 laptops |
| G10 | Asset lifecycle | Verify every geometry, material, texture and render target created by the Studio is disposed on unmount (`renderer.info.memory` returns to baseline) | Counts return to baseline after leaving |

## 5. Non-goals

Lowering the visual tier for everyone, removing world features, replacing 3D with video or images, or changing the Studio's information architecture.
