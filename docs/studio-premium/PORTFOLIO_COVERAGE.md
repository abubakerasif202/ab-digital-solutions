# Exhibition audit

All 20 canonical records, sorted by name. Screen numbers retain the dataset order. Extra views are approved supplementary captures. Direct links follow the destination policy.

|No.|Screen|Project|Destination|Extra views|
|---|---|---|---|---|
|1|13|[1st Class Express](https://www.1stclassexpress.com.au/)|Live website|0|
|2|6|[24/7 Truck Tyre Services](https://www.247trucktyreservices.com.au/)|Live website|0|
|3|4|247 Inventory System|Staff-access system|0|
|4|12|[4 Point Concrete](https://4point-concrete-website.vercel.app/)|Hosted website showcase|0|
|5|5|[Adelaide Wholesale Tyres](https://adelaidewholesaletyres.com.au/)|Live website|0|
|6|3|[Aftab & Sons Transport](https://www.aftabandsons.com.au/)|Live website|0|
|7|15|[Cheap Adelaide Removalist](https://www.cheapadelaideremovalist.com.au/)|Live website|0|
|8|10|[DECENT Development](https://www.decentdevelopment.com.au/)|Live website|0|
|9|16|[Fresh Stop](https://www.freshstop.com.au/)|Live website|0|
|10|8|[Gala Rentals](https://www.galarentals.com.au/)|Live website|0|
|11|14|[HF Removals Adelaide](https://www.hfremovalsadelaide.com.au/)|Live website|1|
|12|1|[Jufaja Construction / Jufaja Homes](https://www.jufajaconstructions.com.au/)|Live website|0|
|13|7|[Maple Rentals](https://www.maplerentals.com.au/)|Live website|0|
|14|11|[Milestone Development](https://milestonedevelopment.com.au/)|Live website|0|
|15|2|[Milestone Renovate](https://milestonerenovate.com/)|Live website|3|
|16|20|[MRK Removals Adelaide](https://mrkremovalsadelaide.com.au/)|Live website|1|
|17|19|[On Call Trailers](https://oncalltrailers.com.au/)|Live website|1|
|18|18|[Pept Up Labs](https://peptuplabs.com.au/)|Live website|1|
|19|17|[Wild Pest Solutions](https://wildpestsolutions.com.au/)|Live website|3|
|20|9|[ZQ Removals](https://zqremovalsadelaide.com.au/)|Live website|1|

## Presentation and verification

There are 18 public sites, one hosted showcase and one staff-access system. All have case studies. The system retains its case study without a public login link. The two sizes for every screen are regenerated with npm run studio:optimise. The visual regression check compares downsampled RGB values against the same crop of the canonical image. The approved mobile captures are ZQ Removals, HF Removals Adelaide, Wild Pest Solutions, Pept Up Labs, On Call Trailers and MRK Removals Adelaide. Other projects use approved desktop imagery. No mobile view was simulated by cropping a desktop image.

Each screenshot named project-N.jpg uses the zero-based source index, one less than the Screen number. External links were checked against the catalogue. Reachability of external websites was not tested.

## Phase 2 mobile review

The Studio resolves 18 portrait exhibits. Six are the previously approved gallery files and twelve are local public-site captures under public/studio/mobile. Additional captures cover 1st Class Express, 247 Truck Tyre Services, 4 Point Concrete, Adelaide Wholesale Tyres, Aftab Sons Transport, Cheap Adelaide Removalist, Decent Development, Fresh Stop, Gala Rentals, Maple Rentals, Milestone Development and Milestone Renovate. The original PNGs are under .asset-cache/p2. These additional images have no recorded owner approval. Jufaja Homes returned HTTP 503 on the new public check. 247 Inventory System was excluded from browsing. Both retain desktop presentations. No desktop crop replaces a missing mobile capture. Catalogue membership, portrait dimensions, unique paths, public destinations and desktop derivatives are covered by tests.

The twelve WebPs were compared against their corresponding cached full-viewport PNGs at 60 × 130. Mean absolute RGB channel error ranged from 3.19 to 4.29 on a 255 scale. The sheet .asset-cache/p3/mobile-audit.jpg shows the twelve distinct sites. This checks the local derivatives and does not establish new approvals.
