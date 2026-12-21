# Phase 3 handover

Work remains uncommitted on feature/studio-premium-colab-production in /home/abuba/projects/ab-premium. Existing uncommitted work was retained. No deployment, push, merge or paid allocation occurred. The build is a review candidate. The requested character quality, complete architectural GI and performance targets remain open.

## Implementation map

- tools/studio-production/cast_assets.py consolidates the four Rocketbox base models and derives four optional portrait meshes. The character runtime under app/studio/world/characters preserves the skeleton and borrows base materials. Portraits load inside 2.5 metres on tiers above low and switch back beyond 3.2 metres. Once loaded, each stays resident until disposal. Existing typing, blinking and working gestures continue. This pass does not establish new anatomical rigs or a full animation rebuild.
- app/studio/scene/Interiors.tsx and room components integrate the five local Cycles floor maps, pendant arrays, glass table, meeting presentation and workstation details. The presentation opens the gallery. The receptionist offers a reception interaction. Landmarks.tsx adds bridge structure and cloud movement. Studio navigation, contact routes, mobile previews, audio, collision and existing tours were retained. No complete interaction or furniture overhaul was achieved.
- StudioScene.tsx overlaps foreground preparation and separates startup stalls from automatic quality decisions. load-model.ts and the browser probes measure startup stages. Both cache revisions are r7. All 20 screen pairs matched the pre-optimisation checksums. No edits to conventional pages, business facts, pricing or contact data were required.
- tools/studio-production contains the pilot supervisor, worker and export changes. PHASE_3_GPU_REPORT.md explains why the preflight refused allocation. PHASE_3_PERFORMANCE.md reports three real hardware starts. PHASE_3_VISUAL_COMPARISON.md indexes the images and limitations.

## Reproduction

Use Node 22 with the existing native Linux dependencies. Keep the original cast sources separate from the output directory. The following local commands reproduce the generation steps and checks. Asset generation writes to public/studio. Increment both version constants if producing different bytes.

```sh
PY=.asset-cache/p3/env/bin/python
"$PY" tools/studio-production/cast_assets.py .asset-cache/p3/worker/models public/studio/models
"$PY" tools/studio-production/blender/interiors.py .asset-cache/phase3/bakes
node tools/studio-production/pack-light.mjs
npm run studio:validate
npm run studio:optimise
npm run studio:export-colab
python3 -B -m unittest discover -s tools/studio-production -p 'test_*.py'
npm run verify
npm run build
npm run studio:preview
```

In a second terminal with the production preview on loopback port 3100, use fresh evidence directories. Hardware runs require Windows Chrome and the existing Windows Playwright install.

```sh
for i in 1 2 3; do npm run studio:hardware -- "repeat-$i-cold"; done
export CHROMIUM_PATH=$(echo ~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome)
QA_OUTPUT_DIR=.asset-cache/phase3/repeat-benchmark npm run studio:benchmark
QA_OUTPUT_DIR=.asset-cache/phase3/repeat-qa npm run studio:qa
npx playwright test --config tools/studio-production/playwright.config.mjs tests/e2e/virtual-studio.spec.mjs tests/e2e/studio-immersive.spec.mjs -g 'WebGL context loss|model load failure|keyboard enters|warmup precompiles'
```

## Verification record

Studio validation passed 118 tests. Optimisation reproduced the existing screen bytes. The local export inventoried 96 assets. All six Python worker and budget tests passed. The Node suite includes the 540 existing cases and five additions covering the cast and floor assets. The benchmark and 48-shot QA sweep ran on Linux SwiftShader before the last software scheduling fix. Their reports contain zero errors and warnings including Three.Clock deprecation. Physical mobile hardware and cross-browser coverage remain unverified.

The original focused checks exposed two separate software rendering delays. First, entering the room while the background groups were pending exceeded the warmup expectation. Then SwiftShader still had enough queued work to time out on the first room click. Parallel static preparation alone and a smaller preparation scissor alone did not fix that. The final software path staggers submissions and primes an 8 × 8 scissor, restores the original scissor state, and uses normal resolution for the presented frame. Reduced motion now prepares reception directly. On software WebGL with reduced motion, entry waits for all stages and polls a WebGL fence for up to 15 seconds. This can increase software startup time. On hardware with standard motion the three measured runs use the same foreground release and quality policy.

The first successful focused run (spec9.log) passed all four unmodified assertions covering room/quality shader links, keyboard focus, context loss and model recovery. Earlier failed traces remain local in the numbered output directories. These four checks are a subset of the full browser suite.

Priorities for the next review are a replacement head and hand art pass with separate eyelid and finger contact controls, per-room reflection and lighting work, and a split of the foreground interior shader workload. Require evidence of a provider-backed spending bound before any paid pilot.

The repeat in spec10.log hit a second limit. The 20-second application watchdog could mark a progressing renderer as failed during the wait for the final software frame. StudioExperience.tsx now observes the finite data-warmup sequence and resets the stall deadline on phase changes. Unrelated controls and DOM changes do not reset it. This is a change to fallback timing. Actual stalls still have a 20-second limit, while total loading across phases can exceed 20 seconds. The focused tests and their deadlines remain unchanged.

**Final result** — build11.log records a successful npm run build including lint, typecheck, 545 passes and 53 generated pages. spec11.log records two consecutive sandboxed Chromium SwiftShader runs with --repeat-each=2 --workers=1. All eight checks passed in 2.2 minutes. git diff --check passed. The hardware timing series predates the last software-specific changes and progress watchdog. The evidence archive is .asset-cache/phase3/Phase-3-evidence.zip and includes the comparison sheets, original captures, silent walkthrough, reports and verification logs.
