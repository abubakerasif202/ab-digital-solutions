# Commercial pricing review — for owner approval

Prepared 4 December 2026 from the source at `origin/main` e22ec6d (the live site). **No price has been changed.** Every figure below is quoted from the code; the "proposal" column is a suggestion that needs the owner's decision before anything is edited.

## 1. Every published price reference

| # | Where it appears (source) | Visible on | Wording today |
|---|---|---|---|
| P1 | `app/agency-home.tsx:50` | Homepage hero | "Professional websites from $500 AUD." |
| P2 | `app/services/service-data.ts:40-41` | `/services/web-design-sydney` title and search snippet | "Websites from $500 AUD"; "Basic small business websites from $500 AUD; custom websites are quoted in writing." |
| P3 | `service-data.ts:43`, `contact-options.ts:70` (`budgetHelp`), `public/llms.txt:8` | Sydney page hero, both enquiry forms, llms.txt | "Basic small business websites start from $500 AUD. Typical custom projects cost more, and final pricing depends on scope." |
| P4 | `service-data.ts:62` | Sydney page FAQ | $500 basic; focused custom service websites and larger sites quoted in ranges (see P7–P8) |
| P5 | `service-data.ts:102` | `/services/ecommerce-website-development` FAQ | "product catalogue websites and quote-driven storefronts typically start from $3,500 to $6,000"; full platforms higher |
| P6 | `contact-options.ts:66` (`contactScopeNote`) | Contact page, under the service choices | "Custom business software, inventory platforms and e-commerce builds typically scope from $4,000+ depending on integrations." |
| P7 | `landing-data.ts:429-435` | `/guides/website-cost-australia` "typical ranges" | $500 basic; $2,000–$4,000 focused custom; $4,000–$8,000+ larger; **$3,500–$6,000 catalogue / quote storefronts**; $6,000–$12,000+ full e-commerce; $1,500–$3,500 SEO; $4,000–$8,000 internal tools, $8,000–$18,000+ larger platforms |
| P8 | `landing-data.ts:144, 214, 308, 387` | Tradie, small-business, Parramatta and Penrith landing FAQs | $500 basic; $2,000–$4,000 focused custom; larger multi-page sites higher |
| P9 | `service-data.ts:144` | SEO service FAQ | Audits and on-page sprints $1,500–$3,500 |
| P10 | `service-data.ts:186` | Branding service FAQ | Copywriting and messaging $1,200–$2,500 |
| P11 | `service-data.ts:224` | Digital marketing FAQ | Landing pages and tracking $1,500–$3,500 |
| P12 | `service-data.ts:292` | Custom software FAQ | Focused tools $4,000–$8,000; larger platforms higher |
| P13 | `contact-options.ts:51-55` | Budget bands on both forms | $500–$2,000 · $2,000–$4,000 · $4,000–$8,000 · $8,000–$15,000 · $15,000+ · Not sure yet |
| P14 | `app/layout.tsx:133` | Organisation JSON-LD `OfferCatalog` | Service names only. **No price** is published in structured data. |
| — | `service-data.ts` (website-maintenance) | Maintenance page | **No price.** Monthly care plans and support blocks are described without figures. |

## 2. Conflicts and gaps

| ID | Finding | Evidence | Risk |
|---|---|---|---|
| C1 | E-commerce entry price conflicts: **$3,500** (P5, P7) against **$4,000+** (P6). | `service-data.ts:102`, `landing-data.ts:432` vs `contact-options.ts:66`. A TODO at `landing-data.ts:424` already records this. | A visitor reading the guide, then the contact page, sees two different floors for the same work. |
| C2 | The $500 offer has **no published inclusions**. Every reference says "basic" and "scope agreed before work begins", but nothing says what a basic site contains (pages, template vs custom, domain/hosting, revisions, timeline). | P1–P4, `budgetHelp` comment "inclusions are agreed per project". | The headline offer is attractive but vague. Enquiries arrive with mismatched expectations; competitors that publish packages look more transparent. |
| C3 | Homepage says "**Professional** websites from $500"; every other reference says "**Basic small business** websites from $500". | P1 vs P2–P4. | "Professional" invites the expectation that custom work starts at $500 — the exact implication the brief asks to avoid. |
| C4 | Maintenance and hosting have **no published price**, although "web maintenance and support" queries are the site's largest non-brand impression group (see `docs/phase-3-commercial-growth.md`). | Maintenance page copy. | Price-comparing visitors leave to competitors that publish a monthly figure. |
| C5 | Custom software floor is stated twice consistently ($4,000), but grouped with e-commerce in P6, which is how C1 arose. | P6, P12. | Low — fixed by resolving C1. |

## 3. Options for the owner (choose one per row; nothing is applied until approved)

| Decision | Option A | Option B | Note |
|---|---|---|---|
| D1 — E-commerce floor (C1) | Use **$3,500** everywhere; change the contact note to "e-commerce builds typically start from $3,500 and custom software from $4,000". | Use **$4,000** everywhere; change P5 and P7 to $4,000–$6,000. | One-line copy change in two or three files once chosen; tests in `tests/*.test.mjs` pin the strings. |
| D2 — $500 inclusions (C2) | Publish a short "What the $500 basic website includes" list (for example: number of pages, mobile layout, contact form, basic on-page SEO, one revision round, what is *not* included such as custom design, e-commerce, copywriting, hosting). **The owner must supply the actual inclusions.** | Keep inclusions per project, but add a one-line "what changes the price" explainer next to every $500 mention. | Option A is the stronger conversion asset; it must reflect what the owner will actually deliver for $500. |
| D3 — Homepage wording (C3) | "Basic small business websites from $500 AUD." (matches every other page) | Keep "Professional websites from $500 AUD." | Option A removes the only wording that could imply custom work at $500. Recommended. |
| D4 — Maintenance price (C4) | Publish a monthly starting figure for care plans and a block-hours figure. **Owner supplies the figures.** | Keep unpriced; add "quoted after a free website check". | |
| D5 — Structured data | Keep prices out of JSON-LD (current). | Add `priceSpecification` for the $500 basic website only. | Recommend A until D1–D4 are settled; structured prices must match the page exactly. |
| D6 — GST wording | State next to each price whether it includes GST ("inc GST" or "+ GST"). | Leave unstated (current: no page mentions GST). | Observed: 6 of 10 competitors also leave it unstated (`docs/competitor-analysis-2026-12.md`). The owner's tax position decides the wording; nothing is assumed here. |

## 4. Proposed canonical price list (draft — owner to confirm every figure)

The site sells five different things that are easy to blur. The proposal keeps every figure already published, resolves C1 with the lower published floor, and leaves blank whatever the owner has never published. **Nothing below is applied.**

| Class | What it is | Proposed canonical wording | Status |
|---|---|---|---|
| Starter website | Basic small business website, scope agreed in writing | "Basic small business websites from $500 AUD. Custom projects cost more and are quoted in writing." | Approved price (P1–P4). Inclusions: **owner to supply** (D2). Homepage wording to align (D3). |
| Custom website | Focused custom service websites; larger multi-page sites | "Focused custom websites typically $2,000–$4,000; larger sites $4,000–$8,000+." | Already published consistently (P4, P7, P8). No change. |
| E-commerce | Catalogue / quote storefronts; full online stores | "Catalogue and quote-driven stores typically start from $3,500 (to $6,000); full e-commerce platforms $6,000–$12,000+." | Recommended resolution of C1 = **Option A ($3,500)**, because two of three references and the guide already say $3,500. Requires changing only `contactScopeNote` (P6) to "E-commerce builds typically start from $3,500 and custom business software from $4,000, depending on integrations." **Owner decision D1.** |
| Hosting and maintenance | Hosting, updates, care plans, support blocks | Not published. Proposal: publish a monthly "from" figure **only after the owner supplies it** (D4). | Gap (C4). |
| Ongoing marketing | SEO, content, landing pages, ads management | SEO audits / on-page sprints $1,500–$3,500; copywriting $1,200–$2,500; landing pages and tracking $1,500–$3,500 (all project-based, already published). Monthly retainers: not published. | Consistent today. No change proposed. |
| Custom software / automation | Internal tools, inventory, workflow systems | "Focused tools typically $4,000–$8,000; larger platforms $8,000–$18,000+." | Consistent (P7, P12). No change. |

No package inclusions, guarantees or timelines are proposed here: the owner has not published any, and inventing them would create commitments.

## 5. Central pricing configuration (proposal to prevent future drift)

C1 happened because the same fact lives in four files as free text. Proposal, for implementation only after D1–D4 are decided:

1. Create `app/pricing.ts` exporting one typed, frozen object, for example:
   ```ts
   export const pricing = {
     starterWebsite: { from: 500 },
     customWebsite: { focused: [2000, 4000], larger: [4000, 8000] },
     ecommerce: { catalogue: [3500, 6000], platform: [6000, 12000] },
     customSoftware: { focused: [4000, 8000], larger: [8000, 18000] },
     seo: [1500, 3500], copywriting: [1200, 2500], landingPages: [1500, 3500],
     maintenance: null, // unpublished until the owner supplies figures
   } as const;
   export const aud = (n: number) => `$${n.toLocaleString("en-AU")}`;
   ```
2. Build every price sentence in `service-data.ts`, `landing-data.ts`, `contact-options.ts` and `agency-home.tsx` from it (template strings), so a figure exists exactly once. Budget bands (P13) stay a separate, append-only list because stored enquiries depend on their exact text.
3. Add a Node test that scans `app/**/*.{ts,tsx}` and `public/llms.txt` for `$` followed by digits and fails if any figure is not produced from `pricing.ts` or listed in an allow-list (budget bands). `public/llms.txt` is static, so the test compares its price lines with the config.
4. Keep JSON-LD price-free (D5 Option A) until the list is settled.

This is a refactor of copy plumbing, roughly 150 changed lines with tests, and should land in its own commit after the owner's decisions so the diff shows only the agreed wording changes.

## 6. Guardrails for any change

- No guarantee, discount, deadline or availability claim is proposed.
- "From $500" must always be paired with "basic" and with "custom projects cost more" wording.
- When a figure changes, update every row in §1 in one commit, plus `public/llms.txt` and the pinned tests, so the site never shows two prices for the same thing again.

## Decisions applied, 6 December 2026

- D1 (C1): the owner chose $3,500 as the e-commerce floor. The enquiry scope note now states e-commerce from $3,500 and custom business software from $4,000.
- D3 (C3): owner decision, 6 December 2026. The homepage says "Professional websites from $500 AUD" with "Starter websites for small businesses, with tailored solutions for custom websites, e-commerce and advanced business systems." Other pages keep "Basic small business websites".
- Enquiry budget ranges (P13) are now: Under $1,000 · $1,000–$2,000 · $2,000–$4,000 · $4,000–$8,000 · $8,000+ · Not sure — discuss my project. Older values are still accepted by the API.
- D2, D4 and D6 (inclusions, maintenance price, GST wording) remain open.
