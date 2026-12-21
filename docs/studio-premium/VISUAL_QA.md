# Visual QA

All browser evidence is local Chromium 158.0.8127.88 on ANGLE SwiftShader. Use .asset-cache/premium as the evidence root. Baseline frames are in baseline. The intermediate review directory captures the viewport, room and light refinement before r5. QA blocks non-local and API requests. Production contact delivery was not exercised.

The reception sweep uses 3840×2160, 2560×1440, 1920×1080, 1536×864, 1440×900, 1366×768, 1280×720, 1024×768, 768×1024, 430×932, 390×844, 375×812 and 360×800. Room and project captures use 1440×900. Browser viewport changes do not simulate physical mobile GPUs.

## Review notes

- The old wide desktop composition cropped most of the desk and put bright screenshots behind the logo. A first camera pass still clipped the counter. The revised wider lens shows the bridge inlay and both banks of timber trim.
- The first 4K pass showed a small central canvas and directory. The active stage now fills 96% of wide viewports. The software drawing buffer is still capped and text inside the world appears coarse.
- The parked gallery visitor initially blocked the lower centre of every capture. The side exhibit now holds the idle visitor. Review the physical phone stand beside approved mobile projects.
- Day and golden hour change the sky, water and directional light. The dark distant buildings still look like a dusk scene. The small department displays and simplified seating warrant further work.
- The options menu successfully entered and exited native fullscreen in Chromium. The 390 px navigation remains in two columns. The lower controls can require scrolling.
- Cast close-ups cover faces and left hands at rest. They do not establish IK, finger contacts or clipping throughout the animation. No physical Safari, Android, headset or dedicated GPU results.

## R5 results

The r5 directory contains 48 captures including 20 project views, four harbour presets and native fullscreen. The separate r5-benchmark directory contains entry, paused arrival, desk and return. All 52 JPEGs decoded, the 13 requested widths matched and the reports logged zero errors. The suite logged seven warnings and the benchmark six, including the clock deprecation and ReadPixels stalls. R5 warmup was 17,264 ms in the reduced-motion sweep. Use the active benchmark for callback cadence. The screenshot sets are local software evidence only.
