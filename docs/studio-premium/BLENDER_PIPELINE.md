# Blender worker

tools/studio-production/blender/render.py runs as a standalone Python process. Blender Z becomes glTF Y. The reception screen is a single mesh with two material groups. Its source dimensions are 3.898 × 4.38 × 0.091 metres in runtime coordinates. The screen sits at (-5, 0, 1.33) behind the arch. Keep the walk footprint and camera waypoints aligned when changing the width.

AUTO chooses 512 px atlas and 640 px renders at 4 samples by default, 2048 and 1920 at 128 samples from 6000 MiB free GPU memory, or 4096 and 3840 at 512 samples from 20000 MiB with over 8 GB free disk. Cycles attempts OptiX then CUDA with CPU devices deselected, then CPU. The atlas is a diagnostic output. All presets export identical GLB geometry.

Job folders include preset and a hash of worker and cast. Completed PNGs have SHA-256 sidecars. Import accepts exactly reception.glb and sha256. A checksum protects against accidental corruption only. Keep large source and render files outside public.
