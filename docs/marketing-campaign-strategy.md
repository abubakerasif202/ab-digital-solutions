# Marketing campaign strategy — proposals for owner approval

Prepared 4 December 2026. **Nothing has been launched, no money has been spent and no advertising account has been touched.** Campaign names are not yet in `APPROVED_CAMPAIGNS`, so any link using them today records as `unlisted`. Keyword volumes and costs are not given because none were measured; validate each group in Google Ads Keyword Planner before setting budgets.

## 1. Principles

- Every ad lands on an existing, relevant page and repeats only claims that page makes. No new pages are created for ads, and there are no doorway or suburb-swap pages.
- Price wording always pairs "$500" with "basic" and never implies custom work at that price (`docs/commercial-pricing-review.md`).
- No guarantees, discounts, countdowns, "limited spots" or ranking promises.
- Measure landing views per approved campaign (query 11) and real enquiries in the qualified-lead log (`docs/lead-measurement-plan.md` §5). Analytics cannot attribute an enquiry to a campaign.

## 2. Campaign names and analytics compatibility

Verified on 4 December 2026 by running each name through `attributionLabel` and the server's `sanitizeLabel`: all seven are lower-case, use only `a–z` and `-`, are 14–19 characters (limit 40), contain no digits, and have no segment of 20 characters or more. Each is stored verbatim **once added to `APPROVED_CAMPAIGNS`**; before that, it is stored as `unlisted`.

| Campaign ID | Audience | Landing page (existing) | Length |
|---|---|---|---|
| `sydney-webdesign` | Sydney small businesses | `/services/web-design-sydney` | 16 |
| `west-sydney-web` | Western Sydney businesses | `/services/web-design-parramatta` (Parramatta-area ad groups) or `/services/web-design-penrith` (Penrith-area ad groups) | 15 |
| `tradie-websites` | Tradies and construction | `/services/web-design-for-tradies` | 15 |
| `removalist-web` | Removalists and transport | `/services/web-design-for-tradies` (its copy names removalists and transport operators and cites `hf-removals-adelaide`) | 14 |
| `ecommerce-starter` | Small online stores | `/services/ecommerce-website-development` | 17 |
| `website-redesign` | Businesses with outdated sites | `/services/web-design-sydney` | 16 |
| `business-automation` | Businesses with manual admin | `/services/custom-software-business-systems` | 19 |

**Naming convention.** Campaign IDs as above. Use `utm_source=google` (or `facebook`, `linkedin`), `utm_medium=cpc` (or `paid_social`), `utm_campaign=<id>`. Ad groups and ads are named inside the ad platform only (for example `sydney-webdesign / affordable / rsa-1`); do not put ad-group names in UTM values, because anything outside the approved list is discarded. Example: `https://www.abwebstudio.com.au/services/web-design-for-tradies?utm_source=google&utm_medium=cpc&utm_campaign=tradie-websites`.

**To approve:** add the chosen IDs to `APPROVED_CAMPAIGNS` in `app/lib/analytics-labels.ts` in a reviewed commit before the first ad goes live.

## 3. Campaign proposals

Headlines ≤ 30 characters, descriptions ≤ 90 characters (Google responsive search ads). Every line below was checked against its landing page's copy on 4 December 2026 (`app/services/service-data.ts`, `app/services/landing-data.ts`); re-check after any copy change.

### sydney-webdesign — Sydney small businesses
- Keyword groups (to validate): web design sydney; small business website sydney; affordable website sydney; website designer sydney.
- Headlines: "Sydney Small Business Websites" · "Basic Websites From $500 AUD" · "Custom Sites Quoted in Writing" · "See Our Client Projects"
- Descriptions: "Basic small business websites from $500 AUD. Custom projects are quoted in writing." · "Mobile-first websites for Sydney businesses. Tell us what you need for a written quote."
- Note: the Sydney page currently ranks around position 50–90 for its head terms (`docs/phase-3-commercial-growth.md` §5); paid search is the faster test of demand.

### west-sydney-web — Western Sydney
- Keyword groups: web design parramatta; website design penrith; web designer western sydney; web design merrylands.
- Headlines: "Western Sydney Web Design" · "Parramatta & Penrith Websites" · "Basic Websites From $500 AUD"
- Do not advertise a Merrylands office: `app/site-config.ts` publishes no street address, and Merrylands appears only in the Parramatta page's list of nearby areas.
- Descriptions: "Websites for Parramatta and Penrith businesses. Basic sites from $500; custom quoted."
- Geo-target the ad, not the page: no new suburb pages.

### tradie-websites — tradies and construction
- Keyword groups: tradie website; builder website design; plumber/electrician website; construction company website.
- Headlines: "Websites for Tradies" · "One-Tap Calls, Mobile Quotes" · "Basic Sites From $500 AUD"
- Descriptions: "Websites for tradies and builders, with clear services and a mobile quote form."

### removalist-web — removalists and transport
- Keyword groups: removalist website; removals company website design; transport company website.
- Headlines: "Websites for Removalists" · "Removals Projects in Our Work" · "Basic Sites From $500 AUD"
- Descriptions: "Sites built for removals and transport firms. See the projects, then ask for a quote."
- Evidence: case studies `hf-removals-adelaide`, `mrk-removals-adelaide`, `zq-removals`, `cheap-adelaide-removalist`, `aftab-sons-transport`. Several are Adelaide businesses: do not imply they are Sydney clients.

### ecommerce-starter — small online stores
- Keyword groups: small business online store; ecommerce website design sydney; product catalogue website.
- Headlines: "Online Stores for Small Brands" · "Product Catalogue Websites" · "Quote-Driven Storefronts"
- Descriptions: hold the price line until the owner settles decision D1 in the pricing review ($3,500 vs $4,000 floor). Without a price: "Catalogue and online store builds for small businesses. Tell us your products for a quote."

### website-redesign — outdated websites
- Keyword groups: website redesign; redesign my website; update old website; website refresh small business.
- Headlines: "Is Your Website Out of Date?" · "Website Redesign for SMEs" · "Redesigns, Not Templates"
- Descriptions: "Custom websites and redesigns, not templates, built mobile-first. Ask for a written quote."
- The Sydney page names "website redesigns, not templates" in its intro, but has no redesign-specific section; see §4.

### business-automation — manual admin
- Keyword groups: business automation australia; custom inventory system; workflow automation small business; custom business software.
- Headlines: "Automate Repetitive Admin" · "Custom Business Systems" · "See an Example Workflow"
- Descriptions: "Inventory and admin systems built around how you work. Focused tools quoted in writing."
- Evidence: `247-inventory-system` case study and the workflow example on `/services`.

## 4. Landing-page gaps (for owner decision, not built)

| Gap | Option |
|---|---|
| No removalist-specific landing page | The tradies page already serves removalists and transport. Build a separate page only if the campaign shows demand **and** the page can carry unique proof (five removals/transport case studies exist). |
| No redesign section | Add a short "Redesigning an existing website" FAQ to `/services/web-design-sydney` (copy for owner approval). |
| E-commerce price conflict | Resolve D1 before running `ecommerce-starter`. |

## 5. Negative keywords (starting list, account level)

free, free website, template download, wix, squarespace templates, wordpress theme, course, tutorial, how to, learn, jobs, job, salary, career, internship, freelance jobs, upwork, fiverr, cheap logo, hosting only, domain only, web design software, app, canva, examples (for non-portfolio ad groups), pdf, university, tafe.

Per campaign: exclude "ecommerce" from `sydney-webdesign`; exclude "website" generic informational terms ("what is a website") everywhere; exclude competitor brand names unless the owner chooses to bid on them (not recommended).

## 6. Launch checklist (owner)

1. Approve campaign IDs and add them to `APPROVED_CAMPAIGNS`.
2. Settle pricing decisions D1–D3.
3. Validate keyword groups and budgets in Keyword Planner; set daily caps.
4. Confirm the Google Business Profile details match the site (name, phone, service area).
5. Turn on conversion tracking only through the existing first-party events; do not add the Google Ads tag without a privacy review.
