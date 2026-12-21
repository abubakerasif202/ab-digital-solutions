# Phase 3 GPU report

## Account and decision

The isolated ADC profile worked. Colab CLI 0.8.1 reported **195.90 units before and after**, 0.00 units/hour, zero assignments and no active sessions. The project consumed **0.00 units**. No runtime needed stopping. There was no purchase, subscription change or AWS activity.

The CLI reports the current aggregate rate. An idle rate cannot price an unallocated T4 or L4. The available start and usage interfaces supplied no binding upper rate in advance. The [Colab FAQ](https://research.google.com/colaboratory/faq.html) describes variable resources. The authorised precondition therefore failed. The safe approved runtime under current information is zero. No NVIDIA allocation, CUDA, GPU Cycles duration, utilisation, VRAM, remote downloads or live shutdown were verified.

## Safety and production path

Run `npm run colab:check` and `npm run colab:pilot`. The latter exits with “No verified pre-allocation hourly ceiling. No launch.” This supersedes any earlier suggestion to start a T4 to discover its price. The entry point intentionally supplies no quote. Enabling it requires a verifiable provider rate ceiling and a reliable remote cutoff. A local alarm cannot survive host failure.

In tools/studio-production/pilot.py the available amount is capped at the lower of five units and balance above 190.90. With an established ceiling R in units/hour, wall time is capped at 1800 seconds or floor(0.8 × available × 3600 / R) less 120 seconds, whichever is lower. Reject windows under 180 seconds. Count provisioning inside that window. Recheck usage before tasks and attempt named-session shutdown up to three times in cleanup. Tests simulate faults. They cannot establish provider billing behaviour.

The local export contains render.py, interiors.py and four base GLBs. The proposed workload checks NVIDIA, uploads, bakes five production floor receivers at 128 samples on CUDA and retrieves RGB and JSON diagnostics. The worker samples the process memory and device utilisation. Inspect retrieved files before packing. No remote files entered the site.

## Local evidence

Blender Cycles CPU, 32 samples, three bounces, 256 × 256 per receiver. Per-room elapsed times in seconds were gallery 1.15, meeting 1.77, reception 1.46, study 1.17 and work 1.03. See .asset-cache/phase3/bakes for AO and diffuse arrays, linear RGB and timing JSON. pack-light.mjs converted these to five bounce-*.webp assets. Windows Chrome used Intel Iris Xe for WebGL independently of Blender.
