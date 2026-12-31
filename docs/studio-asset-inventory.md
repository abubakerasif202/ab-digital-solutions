# AB Web Studio — Phase 4 3D Asset & PBR Inventory

Generated deterministically by `node scripts/studio-asset-pipeline.mjs`. Raw source archives are cached locally in gitignored `.asset-cache/` and converted into compressed WebP PBR maps and glTF 2.0 binary (`.glb`) runtime assets.

Total compressed asset footprint: **4.65 MB** across 18 asset packages (within the 6 MB Phase 4 M4/M5 transfer ceiling).

| Category | Runtime Asset | Source | Licence | Geometry / Resolution | Size | Notes |
| --- | --- | --- | --- | --- | ---: | --- |
| PBR Texture Set | `public/studio/textures/marble-*.webp` | https://polyhaven.com/a/marble_01 | CC0 1.0 Public Domain | 512x512 (3 maps) | 9.1 KB | Nero Marquina dark architectural marble (inverted & graded from marble_01 CC0) |
| PBR Texture Set | `public/studio/textures/granite-*.webp` | https://polyhaven.com/a/granite_tile_02 | CC0 1.0 Public Domain | 512x512 (3 maps) | 30.1 KB | Honed architectural dark granite floor slabs |
| PBR Texture Set | `public/studio/textures/walnut-*.webp` | https://polyhaven.com/a/black_walnut_veneer_01 | CC0 1.0 Public Domain | 512x512 (3 maps) | 47.5 KB | Smoked black walnut millwork veneer |
| PBR Texture Set | `public/studio/textures/terrace-*.webp` | https://polyhaven.com/a/sandstone_blocks_04 | CC0 1.0 Public Domain | 512x512 (3 maps) | 84.6 KB | Honed Sydney sandstone rooftop & harbour terrace paving |
| PBR Texture Set | `public/studio/textures/velvet-*.webp` | https://polyhaven.com/a/velour_velvet | CC0 1.0 Public Domain | 512x512 (2 maps) | 96.7 KB | Tactile velour velvet normal & roughness for luxury seating |
| PBR Texture Set | `public/studio/textures/asphalt-*.webp` | https://polyhaven.com/a/asphalt_02 | CC0 1.0 Public Domain | 512x512 (3 maps) | 192.1 KB | Sydney CBD street asphalt aggregate |
| Architectural / Interior GLB | `public/studio/models/lounge-chair.glb` | https://polyhaven.com/a/mid_century_lounge_chair | CC0 1.0 Public Domain | 6,148 tris / 4,203 verts | 255.1 KB | Executive Consultation Lounge luxury mid-century armchair |
| Architectural / Interior GLB | `public/studio/models/accent-chair.glb` | https://polyhaven.com/a/modern_arm_chair_01 | CC0 1.0 Public Domain | 8,916 tris / 5,851 verts | 340.5 KB | Reception & Creative Studio ruby-upholstered modern armchair |
| Architectural / Interior GLB | `public/studio/models/terrace-sofa.glb` | https://polyhaven.com/a/sofa_02 | CC0 1.0 Public Domain | 2,728 tris / 1,828 verts | 141.9 KB | Rooftop Terrace luxury ruby-upholstered lounge sofa |
| Architectural / Interior GLB | `public/studio/models/coffee-table.glb` | https://polyhaven.com/a/modern_coffee_table_01 | CC0 1.0 Public Domain | 4,504 tris / 3,995 verts | 189.5 KB | Rooftop Terrace architectural coffee table |
| Architectural / Interior GLB | `public/studio/models/indoor-plant.glb` | https://polyhaven.com/a/potted_plant_04 | CC0 1.0 Public Domain | 8,929 tris / 5,882 verts | 348.1 KB | Reception, Gallery & Department architectural potted plant |
| Architectural / Interior GLB | `public/studio/models/botanical-feature.glb` | https://polyhaven.com/a/calathea_orbifolia_01 | CC0 1.0 Public Domain | 16,688 tris / 9,620 verts | 472.1 KB | Reception counter & Rooftop Terrace Calathea Orbifolia botanical |
| Architectural / Interior GLB | `public/studio/models/brass-vase.glb` | https://polyhaven.com/a/brass_vase_03 | CC0 1.0 Public Domain | 2,616 tris / 1,545 verts | 131.8 KB | Turned champagne-brass accent vessel |
| Architectural / Interior GLB | `public/studio/models/pendant-lamp.glb` | https://polyhaven.com/a/modern_ceiling_lamp_01 | CC0 1.0 Public Domain | 5,602 tris / 3,538 verts | 196.6 KB | Architectural studio pendant luminaire |
| Rigged Photorealistic Character GLB | `public/studio/models/char-receptionist.glb` | https://github.com/microsoft/Microsoft-Rocketbox/tree/master/Assets/Avatars/Professions/Business_Female_01 | MIT License (Microsoft Corporation) | 8,966 tris / 6,064 verts / 80 bones | 684.3 KB | Primary hero benchmark: rigged 81-bone photorealistic receptionist with facial rig |
| Rigged Photorealistic Character GLB | `public/studio/models/char-developer.glb` | https://github.com/microsoft/Microsoft-Rocketbox/tree/master/Assets/Avatars/Professions/Business_Male_01 | MIT License (Microsoft Corporation) | 7,435 tris / 4,984 verts / 80 bones | 540.0 KB | Rigged 81-bone studio developer (obsidian suit & ruby tie) |
| Rigged Photorealistic Character GLB | `public/studio/models/char-designer.glb` | https://github.com/microsoft/Microsoft-Rocketbox/tree/master/Assets/Avatars/Professions/Business_Male_04 | MIT License (Microsoft Corporation) | 7,326 tris / 4,669 verts / 80 bones | 414.9 KB | Rigged 81-bone creative lead / designer |
| Rigged Photorealistic Character GLB | `public/studio/models/char-walker.glb` | https://github.com/microsoft/Microsoft-Rocketbox/tree/master/Assets/Avatars/Professions/Business_Female_02 | MIT License (Microsoft Corporation) | 8,640 tris / 5,946 verts / 80 bones | 589.3 KB | Rigged 81-bone executive / studio walker (ruby blazer) |

## Licensing Compliance Notes

- **Poly Haven assets**: Released under CC0 1.0 Universal (Public Domain). Free for commercial redistribution, modification and embedding without mandatory attribution; provenance is archived above.
- **Microsoft Rocketbox Avatar Library**: Released under the MIT License (Copyright (c) Microsoft Corporation). Commercial redistribution and web conversion permitted; copyright and licence notice retained in this inventory and in each GLB's `asset.generator` metadata.
- **Original procedural & studio assets**: `ab-monogram.glb`, `room-environment.envdata`, Sydney landmarks, wildlife rigs, and architectural shell geometry are original AB Web Studio assets.
