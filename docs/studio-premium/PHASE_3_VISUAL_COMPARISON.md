# Phase 3 visual review

Open .asset-cache/phase3/studio.jpg and cast.jpg at native size. Each pair places Phase 2 on the left. The 25.36-second walkthrough.mp4 is a silent Chrome screencast at 1600 × 1000. It includes the arrival, reception, development floor, consultation, portfolio and terrace. Recording overhead makes it unsuitable for frame timing.

## Evidence sources

- .asset-cache/p2/phase3-before and phase3-final contain Windows Chrome screenshots of both builds, including the founder office, consultation, development, creative, portfolio, terrace, four harbour presets and a mobile viewport. Lowercase reception.jpg shows the unobstructed arrival destination. These captures precede the final warmup scheduling adjustment. Mobile is viewport emulation.
- .asset-cache/p3/rig-check and .asset-cache/phase3/rig2 contain isolated Three.js software WebGL views. Each of the four roles has an open face, blink, seated fit and two hand views. The fixture forces the near mesh. These are browser renders, not offline portraits.
- .asset-cache/phase3/qa contains 48 SwiftShader captures including all 20 project selections, responsive widths and fullscreen. Cycles produced lighting data only.

## Findings

Reception and the office gain staggered opal drops on brass fittings. The smaller plant clears the desk. The consultation table now has a smoked glass surface and fluted base, and the screen displays the selected project. Inspect the contact edges around the chairs and desk. The first GPU review showed a white floor. Premultiplied multiply blending corrected that error before the comparison capture.

The floor passes use simplified furniture footprints and interior lights so they carry no fixed daytime sun into night. They approximate contact and bounced shading. Walls and ceilings still rely on shared environment lighting. Room-specific reflection probes and full GI remain open. The workstations still share similar silhouettes. New keycaps and chair changes are less obvious from the room camera.

Bridge bracing and animated cloud layers add depth at dusk. The Opera House shells, distant skyline and harbour reflections still look simplified. Existing water, ferry and traffic systems remain.

The four familiar faces retain their original identity. The strongest changes are the brows, eye glints, hair edges and clothing contours. The diagnostic pairs show only small changes to finger shape and facial anatomy. Hair cards, low-resolution skin detail, ear contours and hand contact remain visible limitations. This is a near-detail pass over the existing rigs. Hero-quality anatomy, new facial expression controls, precise keyboard and mouse contact and individually tailored garments still need work.

## High-resolution cast inspection

The larger castHD.jpg compares 40 fresh 1320 × 1080 WebGL renders from masterHD and portraitHD. The left column of each pair loads the archived original GLB, the right uses the new close mesh. Both use the same rig code, camera and test pose to isolate geometry changes. The blink diagnostic shows pale exposed eye surfaces on the developer. The walker wears sunglasses that obscure eyelid evaluation. The isolated seated pose tests joint deformation and cannot establish keyboard contact.

Reproduce with a sandbox-capable Chromium executable in CHROMIUM_PATH and the archived Phase 2 masters in .asset-cache/p3/worker/models.

```sh
QA_OUTPUT_DIR=.asset-cache/phase3/masterHD node tools/studio-production/cast.mjs --master --hires
QA_OUTPUT_DIR=.asset-cache/phase3/portraitHD node tools/studio-production/cast.mjs --hires
```
