# Hardware and software measurements

## Windows Chrome

Headed Chrome 159.0.8154.113 reported ANGLE Intel Iris Xe Graphics, D3D11. The final run is .asset-cache/p2/release-check/report.json. Browser sandbox enabled. Local production server, 1440 × 900 viewport, DPR approximately 1, high tier and 1279 × 708 WebGL buffer. No physical mobile device or discrete desktop GPU was measured.

| Measurement | Final reception run |
|---|---:|
| Enter click to warmup done | 11,242 ms |
| Submitted frames | 451 in 10 seconds |
| Median submission interval | 16.7 ms |
| Median FPS | 59.88 |
| Slowest 1% mean interval converted to FPS | 29.55 |
| 99th percentile interval | 33.8 ms |
| First and last frame draws | 247 |
| First and last frame triangles | 185,007 |
| Tracked textures | 122 |
| Estimated RGBA8 2D storage | 98.56 MiB |
| Studio URL transfer through sample | 5,586,604 bytes |
| Observed compile, link or parameter calls above 8 ms | 0 |

The probe groups draw submissions by browser animation callback. It cannot measure scan-out or GPU completion. Texture storage estimates assume four bytes per texel and approximate mip levels. Buffers, cubemaps, render targets, driver allocation and true internal formats are outside this estimate. The shader hook measures blocking CPU calls only. The warmup time includes Playwright scheduling and does not isolate individual network or compiler delays.

An earlier build in p2/verified reached 59.88 median, 29.62 low and 6,775 ms warmup. A run overlapping CPU rendering in p2/final-hardware dropped to medium tier, 30.03 median and 5.34 low despite near-60 browser callbacks. Avoid drawing causal conclusions between differently loaded runs. The final 10-second sample averages around 45 submissions per second. These runs do not establish sustained 60 FPS or sub-four-second activation.

## Linux software rendering

The completed benchmark at .asset-cache/p3/bench-retry/report.json used Chromium 148.0.7778.96, SwiftShader low tier and a 412 × 254 drawing buffer. Activation measured 5,757 ms. The 24 callback intervals yielded 2.05 Hz. Studio resource transfers totalled 6,062,684 bytes. Two prior attempts ended with SIGTERM after the desk screenshot. This run reached the return visit. The Phase 1 browser was a different build. No speedup inferred.

The existing staged warmup, demand rendering, sustained two-window downgrade and deferred detail imagery remain enabled. The development-only meter accepts ?stats and F8. Further work needs a throttled network profile, longer moving-camera runs, physical phone measurements and staged asset timing. No quality cap was reduced to meet a target.
