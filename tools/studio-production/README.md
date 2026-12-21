# AB Web Studio production

Use Node 22 in the native Linux checkout. Run the commands from the repository root. No running notebook is needed by the website.

```sh
npm ci
npm run studio:prepare
npm run studio:export-colab
```

The source bundle at `.asset-cache/premium/source.zip` contains the worker and the four local character GLBs. Keep it private. See [Colab setup](../../docs/studio-premium/COLAB_SETUP.md) for the run and download sequence. For a local CPU run with uv installed, use the same bundle.

```sh
ROOT="$PWD/.asset-cache/premium"
uv venv --python 3.11 "$ROOT/env"
uv pip install --python "$ROOT/env/bin/python" bpy==4.5.3 numpy==1.26.4
python3 -m zipfile -e "$ROOT/source.zip" "$ROOT/worker"
(cd "$ROOT/worker" && QUALITY=PREVIEW "$ROOT/env/bin/python" render.py "$ROOT/production")
npm run studio:import -- "$ROOT/production/production.zip"
npm run studio:validate
npm run build
npm run studio:preview
```

Import refuses changes to existing geometry unless explicitly run with `--replace` after the ZIP path. Review the diagnostic images and source first. Bump STUDIO_ASSET_REV in both app/studio/studio-assets.ts and next.config.ts when bytes change. Confirm git diff before shipping. Run `npm run studio:optimise` only to regenerate both WebP gallery resolutions from canonical images. It writes versioned files in public/studio/screens. Review diffs and apply the same revision rule.

In another Node 22 terminal, run the following against the loopback production server. CHROMIUM_PATH is optional when the Playwright browser is installed.

```sh
export QA_BASE_URL=http://127.0.0.1:3100
npm run studio:benchmark
npm run studio:qa
QA_OUT="$PWD/.asset-cache/premium/spec" npx playwright test tests/e2e/studio-immersive.spec.mjs tests/e2e/studio-sound.spec.mjs --workers=1
```

The benchmark records a cold start, skip, browser callback cadence and repeat entry. The QA pass uses reduced motion and checks all 13 window sizes, destinations and projects. Output goes to .asset-cache/premium unless QA_OUTPUT_DIR is set. Benchmarks should run without competing Blender or browser jobs.

## Phase 2 checks

Use the isolated CLI workflow in [GPU execution report](../../docs/studio-premium/GPU_EXECUTION_REPORT.md). The notebook is optional. Run these offline and read-only checks from the Linux checkout.

```sh
npm run colab:check
python3 -B tools/studio-production/test_colab.py
python3 -B tools/studio-production/test_pack.py
npm run studio:cast
```

The cast fixture transpiles the local TypeScript rig and serves only the inspection document, Three.js modules and four local models via Playwright interception. Use CHROMIUM_PATH for a full sandbox-compatible Chromium installation. For lifecycle tests use the sandboxed configuration below with the production server on loopback. Use the Windows probe separately without competing jobs. Specify a fresh directory name to preserve earlier reports.

```sh
npm run studio:hardware -- hardware-review
QA_OUT="$PWD/.asset-cache/p3/spec" QA_TEST_RESULTS="$PWD/.asset-cache/p3/spec-output" npx playwright test --config tools/studio-production/playwright.config.mjs tests/e2e/virtual-studio.spec.mjs -g 'WebGL context loss' --repeat-each=3
```

The development overlay can be enabled via /studio?stats and toggled with F8. The full hardware report is saved under .asset-cache/p2/hardware-review. Use draws.median and draws.low for intervals with WebGL submissions. The top-level FPS fields measure browser callbacks.
