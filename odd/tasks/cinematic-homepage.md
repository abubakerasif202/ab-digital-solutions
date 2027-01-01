# Cinematic homepage

Branch `feat/cinematic-homepage` (worktree, from origin/main 9878be9). Delivery: local only, NO commits, push or deploy until the owner approves. Runner: `npm run verify`, `npx playwright test`.

## Specs
Full brief (verbatim, authoritative): `odd/tasks/cinematic-homepage-brief.md`. Art direction: "AB Web Studio premium portfolio homepage.png" (owner's Downloads).
- S1 Static page matches the reference (brief 2); gold/charcoal/ivory, homepage scope only.
- S2 Header + Sydney hero motion (brief 3A).
- S3 Selected work + "Play the tiny move" 6.4s storyboard (brief 3B).
- S4 Services accordion demos (brief 3C).
- S5 Developer panel lamp + duck, process line, reviews (brief 3D).
- S6 Pricing, FAQ, enquiry, paper plane on real success only, back to top (brief 3E).
- S7 Preserve forms, SEO, analytics, anchors, demos, all content; reduced motion + Pause motion (brief 1, 4).
- S8 Verify, record, screenshots, handover (brief 5). "Do not deploy until I approve the final result."
- Fresh Stop: an unaltered live capture, oranges included (L2 supersedes the citrus rule) on the homepage.

## Tasks
- T1 Baseline evidence and real assets (S8) inline
- T2 Static design: tokens, header, hero, trust, work, services, panel, pricing, faq, contact (S1,S7) inline
- T3 Tiny move (S3) inline
- T4 Other motion (S2,S4,S5,S6) inline
- T5 Tests, browser QA, recordings, docs (S7,S8) inline

## Log
- L1 2027-01-01 owner: "PLAN -> IMPLEMENT -> TEST -> VISUALLY INSPECT -> IMPROVE -> VERIFY. Do not stop after planning... Record the finished animations and show me desktop and mobile previews before deployment. Do not deploy until I approve the final result."
- Decision: the existing 19-project hero stage stays (restyled as laptop + phone, MRK Removals first (Jufaja's live site is paused, L2)) instead of being replaced by a static mock.
- Baseline: lint, typecheck, 551/551 tests, build pass.
- L2 2027-01-01 owner: "use live view of home page of fresh stop don't recreate anything". freshstop.com.au blocks framing (X-Frame-Options DENY), so a fresh unaltered capture is used. It contains oranges; this overrides the brief's no-citrus rule.
- Finding: jufajaconstructions.com.au returned 503 DEPLOYMENT_PAUSED, so the hero keeps MRK Removals first.
- T1-T5 done. Risk: item 6 (visual behaviour only partly covered by automated tests).
- L3 2027-01-01 owner: "leave portraity of founder". Read as: keep the founder portrait on the homepage (restored beside the workspace art).
- Checks: npm run verify and build pass; browser results are reported per spec; the only old-build failure with an identical cause is the missing "Website" checkbox.
- L4 2027-01-01 final: verify and build pass; 112/114 browser specs pass. The 2 failures also fail on the old build at the same line (cinematic-redesign:153 missing 'Website' checkbox; phase3-navigation:74 double-click). Fixed during QA: masthead compaction caused a 13px page shift. Nothing committed or deployed.

- L5 2027-01-01 owner: "remove portrait". Founder portrait removed from the homepage; name, role and bio stay, /about keeps the portrait. Supersedes L3.
