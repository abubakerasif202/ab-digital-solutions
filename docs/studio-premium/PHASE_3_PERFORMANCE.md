# Phase 3 performance

Windows Chrome 159.0.8154.113, Intel Iris Xe, ANGLE Direct3D 11. Three sequential fresh browser launches on the same host, production Next server over localhost, 1440 × 900 viewport, automatic quality, no throttling. Playwright intercepts external requests. Browser caches are cold, OS and driver caches may persist. See .asset-cache/p2/phase3-r{1,2,3}-cold/report.json. Compare the first recorded series in phase3-{1,2,3}-cold, where two runs dropped to medium during warmup. The final build starts sustained downgrade decisions after the background stage finishes.

Times in milliseconds from the actual Enter click unless indicated. Escape skips the arrival. First draw can be an offscreen preparation draw. Explore indicates the first usable room state. Harness wall time includes locating and clicking the entry button. Submitted FPS uses WebGL draw intervals over 600 display callbacks after settling. The 1% low uses the mean of the slowest percentile of frame times.

| Measurement | Run 1 | Run 2 | Run 3 | Median |
|---|---:|---:|---:|---:|
| Core mount | 321.9 | 371.4 | 322.2 | 322.2 |
| Last JS response | 496.3 | 770.9 | 583.1 | 583.1 |
| Last non-JS response | 4589.7 | 5029.9 | 4771.9 | 4771.9 |
| First WebGL draw | 2534.4 | 2523 | 2337.9 | 2523 |
| Arrival controls | 4340.7 | 4907.1 | 4594.8 | 4594.8 |
| Explore after Escape | 4817.3 | 5387.9 | 5063.9 | 5063.9 |
| Full warmup | 9180.6 | 9216.5 | 8745.7 | 9180.6 |
| Harness wall time to explore | 5958 | 6092 | 5738 | 5958 |
| Harness wall time to full warmup | 10424 | 10027 | 9704 | 10027 |
| GLB parse spans | 1784.7 | 2639.7 | 2163.5 | 2163.5 |
| ImageBitmap spans | 3326.4 | 4964.4 | 3365 | 3365 |
| Upload calls | 701.9 | 649.7 | 341.7 | 649.7 |
| Rig creation | 26.2 | 14.4 | 18.3 | 18.3 |
| Environment attachment | 0.1 | 0.2 | 0.1 | 0.1 |
| Core compile | 1301.1 | 1044 | 1104.9 | 1104.9 |
| Interior compile | 1818 | 1510.7 | 1527.5 | 1527.5 |
| Exterior compile | 1677.2 | 1488.7 | 1375.8 | 1488.7 |
| Median submitted FPS | 59.88 | 59.88 | 59.88 | 59.88 |
| Mean submitted FPS | 44.27 | 44.98 | 45 | 44.98 |
| 1% low FPS | 15 | 29.82 | 29.85 | 29.82 |
| First sampled calls | 229 | 229 | 229 | 229 |
| First sampled triangles | 197977 | 197977 | 197977 | 197977 |

All runs held high at 1279 × 708, with no captured browser errors. The 59.88 FPS median includes alternating 16.7 and 33.3 ms intervals under the 45 Hz high-tier simulation budget. It does not establish sustained 60 FPS. Mean submission was close to the supplied 45.1 FPS. The typical low was close to 29.55 FPS, but one run dropped to 15 FPS. Draw submissions fell from 247 to 229 while geometry grew from 185,007 to 197,977 triangles.

The previous reported 11.24 s included startup work now partially deferred. The harness took 10.03 s to complete warmup. A separate Phase 2 capture in phase3-before was faster at 7.23 s, so a consistent speedup in total loading is unproven. Click-to-exploration missed four seconds in every run.

Core, interior and exterior compile concurrently. Traffic, pedestrians, wildlife and staff continue after controls appear. Parse, image and compile rows sum overlapping asynchronous spans per category. Upload calls measure CPU submission time across the capture. Environment attachment excludes environment generation. Resource responses do not isolate JS evaluation, and hardware GPU command completion was not timed. A next optimisation is to split the distant office and gallery from the interior compile, then profile the first room transition for shader stalls.

The separate Linux SwiftShader benchmark recorded 14.394 s to full warmup and 1.43 Hz callback cadence at 412 × 254 before the final scheduling adjustment. This measures the software path only.
