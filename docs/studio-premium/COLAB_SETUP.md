Phase 2 uses the [direct CLI operator sequence](GPU_EXECUTION_REPORT.md). The notebook below is the earlier optional workflow.

# Colab run

1. Run `npm run studio:export-colab` from WSL. Copy .asset-cache/premium/source.zip and tools/studio-production/notebooks/AB_Web_Studio_Production.ipynb to an accessible local directory.
2. In Colab upload the notebook. Select an available GPU runtime or use CPU. Choose AUTO, PREVIEW, PRODUCTION or ULTRA in the first cell. Use PREVIEW for the first run. Enable persist only if you want to authenticate a Drive mount.
3. Run the cells in order. The setup installs a separate CPython 3.11 environment for bpy 4.5.3. At the upload prompt select your own source.zip. The archive contains executable code. Never use an untrusted bundle.
4. The worker exports the reception mesh, renders a portrait and hand for each imported rig and bakes front-face diffuse lighting. Inspect the preview grid, JSON sidecars, device log and GPU process samples. A requested GPU alone does not establish hardware use.
5. Download checkpoints.zip and production.zip. Without Drive, save checkpoints before disconnecting. To resume, upload source.zip and checkpoints.zip together and use the same preset. With Drive, reuse MyDrive/AB-Studio. Recovery is per output, so a partially rendered frame restarts.
6. Run `npm run studio:import -- /path/to/production.zip` and `npm run studio:validate`. Follow tools/studio-production/README.md for changed geometry, local production build and preview.

The notebook unifies setup, modelling, diagnostics, baking and packaging. It does not regenerate the entire building, skyline or character meshes. A lost ephemeral runtime cannot recover undownloaded files.
