# Buyer journey redesign

Branch `feat/buyer-journey-review` from `99bf6fe`. No commits, push or deploy without owner approval. Tests: `npm run verify` (Node 22), Playwright against `next start --port 3100`.

## Specs

- S1 Figma: use https://www.figma.com/make/sgWJxoxYZ31EjpngI1uBjp/Luxury-Studio-Redesign as the visual reference; report blocked access and flag undecided visuals. Superseded in part by S10.
- S2 Hero: keep "Designed to be remembered."; supporting copy "We build websites that help customers request a quote, book a service or buy online. Based in Sydney, working Australia-wide."; "Start a project" primary, "Explore our work" secondary; "Professional websites from $500 AUD" visible and linked to the starter section of the pricing guide; remove the square AB monogram over the harbour; keep the animated ticker and pause control; at 390px order is headline, copy, price, actions, harbour; mobile menu trigger more visible with verified name, focus, open and close; check intermediate widths.
- S3 Starter offer: no approved inclusions exist, so explain scope with the fixed-price written proposal promise and flag it for the owner. Invent no page counts, revisions, timelines, hosting or prices.
- S4 Case studies: "Discuss a website like this" (suitable wording for software); keep "View live website" distinct; keep service preselection; carry a visible, editable project reference into the payload; direct Contact starts clean.
- S5 Portfolio: find examples by goal (enquiries, bookings, selling products, managing operations) from documented functionality; keep industry filters and all 20 projects; quote-request catalogues described accurately.
- S6 MRK: use the existing mobile capture; explain how the first screen serves someone ready to call and someone who prefers a written quote; no unapproved testimonials or figures.
- S7 Forms: beside submit, "We’ll review your brief and suggest a next step. You’ll receive the scope and price in writing before work begins." Preserve destinations, choices, optional fields, privacy link, validation, delivery.
- S8 Studio entry: "Walk through nine spaces, explore client projects in the gallery, or head to the consultation lounge to plan your own." No scene rebuild.
- S9 Verify: checks, build, 390x844, tablet, wide desktop; keyboard focus, reduced motion, overflow; five journeys with mocked delivery; before/after screenshots.
- S10 Owner (mid-task): "i need more premium eye catchy colours i dont like what figma did before".
- S11 Owner (mid-task): "change home page layout too".

- S12 Owner refinement (L8): desktop hero copy, price and actions beside the headline with "Start a project" the clearest first-viewport action and the bridge arch visible; mobile order unchanged. Goal cards on one dark-indigo surface with a coloured top edge each; ticker midnight with saffron type, animation and pause kept. Check header/skip-link overlap on the MRK card.

- S13 Owner (L13): "b but moving bar should thick and ruby colours also 4 rectangles should bit stylish". Palette B (Black Cherry & Champagne) across the site; ticker a thick ruby band; the four goal cards more refined, keeping labels, counts and links.

## Tasks

- T1 Palette tokens (S10) · inline · done
- T2 Homepage layout, hero, ticker, goals (S2, S11) · inline · done
- T3 Goal data and portfolio filter (S5) · inline · done
- T4 Case-study CTA, project reference, MRK (S4, S6) · inline · done
- T5 Form note, starter section, studio copy (S3, S7, S8) · inline · done
- T6 Tests, docs, browser journeys (S9) · inline · done

- T7 Visual refinement (S12) · inline · done

- T8 Palette B rollout, ruby ticker, restyled goal cards (S13) · inline · done

## Log

- L1 Owner's original brief: S1–S9 condense it; quoted strings are verbatim.
- L2 2026-12-09: the Figma Make source is a copy of `main` (agency-home, globals.css, folio-home.css, HarbourPlate, BrandIntro, WorkIndexBody and the case-study page match). No separate design exists to port.
- L3 2026-12-09 owner: S10. Replaces the tide/copper palette in the permanent standard.
- L4 2026-12-09 owner: S11.
- L5 Baseline on 99bf6fe: build exit 0, 462 Node tests pass.
- L6 2026-12-09: `npm run build` passes (470/470 Node tests); 26 scripted browser journeys pass; full Playwright run 153 passed, 17 failed, 1 skipped; the 17 asserted the old design, were updated and their 6 files pass 37/37.
- L7 2026-12-09 owner: show before/after for visual approval; do not commit, push or deploy. Review pack: the local review folder. Fixed after review: muddy coral hero glow (now aqua), 320px offer wrap. Next: final full Playwright run, owner approval.
- L8 2026-12-09 owner: "Keep the new homepage structure, full-width Sydney Harbour panorama, serif headline and featured MRK case study. Make one focused visual refinement pass on the existing branch." Leave ready for visual approval before committing, pushing or deploying.
- L9 2026-12-09: full Playwright run on the pre-refinement build: 168 passed, 2 failed, 1 skipped. web-vitals-listeners passed 3/3 on rerun (intermittent); virtual-studio.spec.mjs:592 (gallery wheel hand-back) also fails 3/3 on untouched 99bf6fe, so pre-existing here. After refinement: build 470/470, affected specs 54/54, journeys 26/26. Header/skip-link overlap was a mid-scroll full-page capture artifact; live behaviour correct. Comparison: the local review folder. Next: owner approval.
- L10 2026-12-09: after skip link + one Tab, focus is inside #main-content at 360-1920. Remaining homepage-visiting specs 41 passed, 1 skipped (virtual-studio spec not rerun; full suite not rerun on the refined build). Observed, not changed: hero buttons stack at 360-375 and 1100. No test pins the new ticker, goal-card or hero-gap rules (pending visual approval).
- L11 2026-12-09 owner: "The revised homepage layout is the baseline. I still dislike the indigo and saffron palette. Build two local colour previews using the exact same layout, typography, harbour image and crop so I can judge colour alone." A - Obsidian & Ruby: obsidian #101114 hero and header, charcoal #232329 cards, pearl #F5F2EE both headline lines, ruby #BC204D primary CTA; "Let the gold AB logo and bridge lights provide the warm accents." B - Black Cherry & Champagne: #120C10 hero and header, #35121F cards, #FFF6E9 body text, #D8B77D italic headline, #A91E46 primary CTA. "In both previews, replace the violet hero glow, four different card-edge colours and electric-violet 'Selected work' accent. Keep the harbour photograph naturally coloured, the $500 AUD offer legible and the animated ticker working. Check contrast for buttons, links and keyboard focus." "Wait for my palette choice before rolling it across the site or deploying."
- L12 2026-12-09: previews built from copies in the local review folder (A port 3101, B port 3102); branch source unchanged. Geometry identical to the branch at 1440 and 390; ticker spec 8/8 on each. Known branch defect for rollout: the featured MRK card focus ring uses the dark-surface accent on the light section (fixed in the previews only). Next: owner picks A or B.
- L13 2026-12-09 owner: "b but moving bar should thick and ruby colours also 4 rectangles should bit stylish".
- L14 2026-12-09: tests updated first (2 RED), then implemented. Build 470/470; keyboard focus rings at least 3:1 on 8 routes; 26/26 journeys; featured-card focus defect fixed. Preview copies removed. Images: the local review folder. Next: full browser suite result, owner approval before commit.
- L15 2026-12-09 owner: "when its done merge pusah deploy". Full browser suite: 169 passed, 1 failed (virtual-studio gallery wheel hand-back, also fails on untouched main), 1 skipped (production gate). Lint, typecheck, 470/470 tests and production dependency audit pass.
