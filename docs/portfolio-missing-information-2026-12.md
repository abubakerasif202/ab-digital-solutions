# Portfolio evidence and missing-information register — 4 December 2026

Live client sites were read with plain HTTP GET requests on 4 December 2026 (homepage and `/sitemap.xml`; no JavaScript rendering, no forms submitted). Only facts visible on those pages were added to `app/project-data.ts`. Ratings, review counts and prices shown on client sites change often and were deliberately **not** copied into case studies.

## What changed in this release

| Project | Added (all verified on the live site) |
|---|---|
| Jufaja Homes | Business challenge (designs, house and land, display homes, custom homes, knockdown rebuild); search detail (XML sitemap, Organization data, illustrative-imagery labelling) |
| Milestone Renovate | Search detail (FAQPage and HomeAndConstructionBusiness structured data, XML sitemap) |
| Aftab & Sons Transport | Challenge, search detail (Service and ContactPoint data), enquiry detail (Request a Quote, WhatsApp) |
| Adelaide Wholesale Tyres | Challenge, search detail, enquiry detail (stock search, cart, no minimum order, quote route) |
| 1st Class Express | Challenge, search detail (service-area pages, structured data), enquiry detail (homepage quote form, phone, email) |
| ZQ Removals | Key feature: cubic-metre and truck-size calculator |
| HF Removals Adelaide | Key feature: move-size planner |
| Wild Pest Solutions | Overview states the free community service; enquiry detail (Request Free Assistance, no payment required) |
| MRK Removals Adelaide | Enquiry detail (owner-coordinated quotes and calls, four-step outline) |
| On Call Trailers | **Correction.** The case study said the car trailer was enquiry-only. The live site now links the 16x6.6 car carrier directly to its own Local Trailer Hire booking listing. |

All of these sites carry an "AB Web Studio" footer credit linking to abwebstudio.com.au.

## Information needed from clients or the owner

Needed for **every** project before publishing more than the live site shows:

- What AB Web Studio built: full build, rebuild or partial work, and which pages and features.
- Launch date and build duration.
- Any measured outcome (enquiries, rankings, load time) with a date range. None is published today, and none may be invented.
- Permission for a client quote or testimonial, with the name and role to attribute.
- Written consent to name the client and show screenshots. Only Fresh Stop's approval is recorded (`docs/fresh-stop-portfolio-qa.md`).

Project-specific gaps:

| Project | Open question |
|---|---|
| Maple Rentals, Gala Rentals | No footer credit; static HTML is client-rendered, so features cannot be verified without rendering. Confirm the build credit and current features. |
| DECENT Development, Milestone Development, 4 Point Concrete, Cheap Adelaide Removalist, Pept Up Labs | No footer credit on the live site. Confirm AB Web Studio built them. |
| DECENT Development | Live copy emphasises duplex/triplex development and project management; the case study says "custom architectural homes and commercial developments". Confirm. |
| 4 Point Concrete | Hosted on a Vercel URL with "concept imagery" labels. Confirm whether it is a demonstration or a client site (`destination: "hosted-showcase"` is kept). |
| 247 Inventory System | Only the sign-in screen is public. Confirm which features may be described. |
| 24/7 Truck Tyre Services | The live site now leads with automotive and truck repairs at a Regency Park workshop; the case study describes a roadside-assistance site. Confirm whether the new scope is AB Web Studio's work before updating. |
| Wild Pest Solutions, On Call Trailers | Both list 0490 176 809. Confirm whether this is a shared line or a placeholder. |
| HF Removals Adelaide, Cheap Adelaide Removalist | They share phone numbers. Confirm the ownership relationship before cross-referencing. |
| Milestone Renovate | The live button reads "Book 15-min call"; the case study says "a call request rather than a confirmed booking". Confirm which is accurate. |
| On Call Trailers | The case study says "specifications appear only where the owner has confirmed them". Confirm this describes the owner's process. |
| MRK Removals Adelaide | The case study says "Quote requests and calls go directly to the owner". Confirm there is no dispatcher or call centre. |
| Pept Up Labs | Regulated product category. The case study's laboratory-research disclaimer was not found in the first screen of the live page. Client and legal sign-off are needed before any further copy. |

## Client-site observations (outside this repository)

These are technical issues on client sites, reported for the owner's follow-up. They do not affect abwebstudio.com.au.

- Aftab & Sons Transport: `www.aftabandsons.com.au` redirects to the apex domain, but the canonical tag points back at `www`. Pick one host for both.
- Fresh Stop: no JSON-LD structured data on the homepage.
- Gala Rentals: recorded as suspended (503) in October; it returned 200 on 4 December 2026. Recheck before any "live" claim.
