# WSL handover

Development candidate on feature/studio-premium-colab-production at /home/abuba/projects/ab-premium. Parent 6f6a77b6674fe3d0d3fe945003e4265785c8c719. All changes are local and uncommitted. The source Windows tree and separate phase branches were preserved. Git borrows objects from the Windows checkout. The delivery archive contains a binary patch against the parent revision. Apply only to a clean copy of that revision after checking with git apply --check.

## Scope and reproduction

- app/studio contains the camera changes, walk and staff obstacles, armature and animation updates, authored display, four light choices, fullscreen and gallery integration. next.config.ts and studio-assets.ts agree on r5.
- public/studio/models/reception.glb is the new Blender asset. scripts/generate-studio-assets.mjs creates both sizes for every canonical project. The r5 pass refreshed 38 of 40 files. The latest two MRK captures were already identical.
- tools/studio-production contains the notebook, Blender worker, ZIP importer, QA script and command reference. tests/studio-premium.test.mjs covers catalogue membership, captures, destinations and ground routing. Run python3 -B tools/studio-production/test_pack.py for import integrity and replacement behaviour.
- See COLAB_SETUP.md and tools/studio-production/README.md for setup. Use the local server on http://127.0.0.1:3100/studio. The notebook and its source ZIP are together in .asset-cache/premium/colab.
- Business content and contact routes, conventional site design, service definitions, contact delivery and SEO files were left intact. No external enquiries, cloud spending, commits, pushes, PRs or deployments.

## Verification

Node 22.23.5 with npm ci. npm run build passed on the intermediate candidate. The r5 verification used npm run verify and the Next build command separately. Lint, route-aware typecheck and 536 tests passed. A final staff path adjustment placed the walking visitor in front of the new barrier on the gallery side. Its nine simulation tests and focused ESLint check passed independently, and it was included in the r5 build.

Seven of eight selected Chromium checks passed together on the pre-r5 candidate. The context-loss check timed out on the entry click before WebGL loss was dispatched. The unchanged test then passed alone on the next build. No assertions were removed. The separate coverage includes desktop pause, replay, room navigation and renderer identity, reduced-motion touch movement, third-person switching, keyboard focus, model failure and sound preferences. The complete cross-browser suite, heap profiling, hardware GPU benchmark and authenticated Colab session remain unverified.

## Release assessment

Do not publish on this evidence. The Studio retains the existing real-time architecture. One screen and the staging, lighting, gallery and interaction changes are a partial production pass. Several workstations remain stylised, with similar layouts and abstract screen content. The existing guide introduces the founder through reception. There is no distinct founder workspace. The contact form remains on /contact. Audio uses directional stereo cues, without continuous listener-tracked room ambience.

Next priorities are measuring the actual hardware rendering budget, evaluating character and furniture intersections along the animated routes, building the remaining authored workstation and meeting-room assets, integrating a validated architectural lightmap and testing physical mobile navigation and accessibility. There is no basis for a 9–10 rating across the requested categories from software screenshots alone.

## Delivery files

The local .asset-cache/premium/AB-Studio-delivery.zip includes the binary patch, notebook, source bundle, Blender pack, CPU render diagnostics, QA evidence and documentation. Extract the archive before use. The source ZIP and patch are under .asset-cache/premium inside the archive. This hidden folder can be opened by entering the path directly. The separate source.zip contains only the trusted worker and four existing cast models. Do not upload the full delivery archive into Colab.

The latest local r6 work is documented in [PHASE_2_HANDOVER.md](PHASE_2_HANDOVER.md). The Phase 1 delivery archive above predates these changes.
