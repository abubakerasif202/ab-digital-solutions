# Local performance evidence

Chromium 158.0.8127.88, Linux headless ANGLE Vulkan SwiftShader, automatic low tier. Software rendering is capped at 105,000 pixels. At 1280 × 800 the r5 WebGL drawing buffer was 412 × 254. This explains visible stair-stepping and small screen text. A 4K browser window does not increase software shader detail to 4K.

| Observation | Value | Interpretation |
|---|---:|---|
| r5 Enter to warmup done | 12,608 ms | One cold local run. Includes the click and Playwright scheduling |
| r5 active animation callbacks | 2.76 Hz | 24 requestAnimationFrame intervals after skip. Does not measure GPU presentation |
| r5 Studio resource transfers through reception | 5,355,747 bytes | Browser Resource Timing transferSize for URLs containing /studio/ |
| Baseline Studio resource transfers | 5,816,947 bytes | Different Chromium build and timing. No causal speedup inferred |
| Entire public/studio inventory | 8,982,922 bytes | Stored footprint including later gallery frames |
| Intermediate 390 × 844 reduced-motion walk | 15,253 ms activation, 5 callbacks in 1,150 ms | Touch emulation on SwiftShader |

The transfer sample excludes Next bundles and other URLs. It cannot establish a complete sub-8 MB compressed initial payload. Idle reduced-motion callbacks around 60 Hz are not rendered frames. An intermediate reduced-motion run during competing CPU work took 41,466 ms. Browser warnings include Three Clock deprecation, ReadPixels stalls and unused CSS preloads during request interception. The full desktop and mobile frame-rate targets remain unverified.

Run npm run studio:benchmark with a local production server and CHROMIUM_PATH set to the test browser. Capture a real hardware run before release and repeat the p99 idle and memory checks in ../studio-gpu-phase4-report.md. Do not compare unlike browser builds as a matched A/B pair.

For r6, see [hardware and software measurements](HARDWARE_PERFORMANCE_REPORT.md). The Windows hardware probe counts draw-bearing frames separately from browser callbacks.
