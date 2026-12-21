# Phase 2 local handover

The candidate is at /home/abuba/projects/ab-premium on feature/studio-premium-colab-production, based on 6f6a77b. Uncommitted Phase 1 and partial Phase 2 work was already present. The Windows source, contact configuration, WhatsApp, other website pages and production are unchanged by this continuation. No commit, push, merge, PR or deployment. No Colab allocation or billing.

## Implementation

The combined tree includes the Blender counter and fluted screen, a dedicated terrace study with founder navigation, 20 catalogue projects and 18 portrait presentations, live lighting presets, seating and architectural detail. This continuation corrected arrival routing, glass collisions, seating and facial transforms, hand orientation and daylight skyline colour. See [visual comparison](VISUAL_COMPARISON.md), [cast review](CHARACTER_QUALITY_REPORT.md), [hardware measurements](HARDWARE_PERFORMANCE_REPORT.md) and [Colab execution](GPU_EXECUTION_REPORT.md).

Changes are scoped to app/studio, Studio assets in public/studio, the r6 rewrite in next.config.ts, scripts/generate-studio-assets.mjs, package scripts, tools/studio-production, Studio tests and docs/studio-premium. The checkout shares Git objects with the existing Windows repository. Keep that source available.

## Reproduction and gates

Use the existing Linux Node 22.23.5 environment. Run from the project root.

```sh
npm run colab:check
python3 -B tools/studio-production/test_colab.py
python3 -B tools/studio-production/test_pack.py
npm run studio:validate
npm run verify
npm run build
npm run studio:preview
```

Run the browser commands from a second terminal, one at a time. See tools/studio-production/README.md for the isolated Playwright command.

```sh
export CHROMIUM_PATH="$HOME/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome"
QA_OUTPUT_DIR=.asset-cache/p3/review-cast npm run studio:cast
QA_OUTPUT_DIR=.asset-cache/p3/review-benchmark npm run studio:benchmark
QA_OUTPUT_DIR=.asset-cache/p3/review-qa npm run studio:qa
npm run studio:hardware -- review-hardware
```

Passed npm run studio:optimise, 113 focused tests, 540 Node tests, production build, standalone verify, three Python tests, 87 inventory hashes and 15 CPU image hashes. The standalone verify logged one anonymous configuration export warning. Naming that export cleared focused lint. The SwiftShader sweep passed 48 screenshots with zero errors and 24 warnings from Three Clock and unused CSS preloads. The benchmark completed after two terminated attempts. Hardware probe passed with zero page errors.

The earlier timeout happened before WebGL loss was dispatched. The original context-loss test passed three consecutive times on the loopback production build in 21.3, 14.3 and 13.8 seconds. No expectation, timeout or assertion was weakened. The original click failure did not recur, so its precise cause remains unproven. Evidence is in .asset-cache/p3/spec/playwright-results.json.

## Outstanding

The candidate falls short of a final architectural visualisation. The cast still needs close-range art, a reviewed LOD and animation-cycle contact checks. The meeting lounge, controller interactions, furniture details, skyline and reflections need further work. Per-room reflection probes and runtime architectural lightmaps are incomplete. No certification of full accessibility, physical Safari or Android, high-end GPU, sustained frame-rate targets, four-second entry or remote GPU execution. No approved public mobile source for Jufaja or staff-only access. The next paid step requires explicit owner approval as described in GPU_EXECUTION_REPORT.md.

## Additional browser interaction evidence

Keyboard entry and focus management, model failure recovery after skip, and touch orbit, pinch and vertical swipe all passed. See .asset-cache/p3/interaction/playwright-results.json. The phase evidence archive is .asset-cache/p3/Phase-2-evidence.zip. It contains reports and captures only. The local working tree remains the source.
