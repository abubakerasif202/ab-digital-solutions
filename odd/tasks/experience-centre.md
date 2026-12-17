# Experience Our Work — interactive demo centre

Objective: turn abwebstudio.com.au into an interactive showcase with three fully working fictional demo products. Branch: `feat/experience-centre` (from `main`). Delivery: commits/push/PR/deploy only on explicit owner approval (AGENTS.md). Test runner: `node --test` via `npm test`; browser specs in `tests/e2e` (Playwright).

## Specs

- S1 Landing: indexed `/experience` section titled "Experience Our Work", headline "Don't Just Look. Try It.", copy "Explore the websites, applications and business systems we build. Real interactions. Working features. No signup required."
- S2 Demos live at `/demo/<slug>` (customer view, `?view=admin` for the admin view), lazy-loaded, `noindex, nofollow`, disallowed in robots, absent from the sitemap; `/experience` is in the sitemap.
- S3 Every demo has: its own visual identity, fictional Australian branding and sample data (AUD, Australian English), responsive layouts, working navigation and flows, a "Reset demo" button, a "Return to AB Web Studio" button and a "Build This for My Business" button.
- S4 Ember & Olive (restaurant): menu, customisation, extras/dietary, cart, pickup/delivery, reservations, simulated checkout, live order progress; admin: revenue, incoming orders, kitchen display, tables, menu editor, inventory, roster, analytics. Signature: a placed order appears in admin and the kitchen display; changing status updates customer tracking.
- S5 AUREL Property Group (real estate): listings, search, price/suburb filters, galleries, favourites, inspection booking, repayment estimator, agent enquiry; admin: properties, leads, drag-and-drop pipeline, inspection calendar, agent performance, inbox, analytics, commission estimates. Signature: a booked inspection appears in the CRM and calendar.
- S6 VANTA Objects (e-commerce): storefront, filtering, galleries, variants, wishlist, cart, promo codes, simulated checkout, order tracking; admin: revenue analytics, interactive charts, products, inventory, customers, fulfilment, refunds, discounts, low-stock alerts, insights. Signature: a purchase updates inventory, revenue, order history and analytics.
- S7 Persistence: demo state is seeded, stored locally per visitor/browser (never a server), has loading/empty/success/error states, and reset restores the seed.
- S8 Lead generation: "Build This for My Business" opens `/contact?demo=<slug>` with the industry service preselected, the demo named, selectable desired features and a requirements field; consent/Do-Not-Track behaviour is unchanged; nothing is ever sent from inside a demo.
- S9 Analytics (consent-respecting, existing pipeline): demo launch, admin visit, feature interaction, completed workflow, enquiry click; submitted enquiries already tracked.
- S10 Quality: keyboard navigation, reduced motion, no horizontal overflow at 360–1920 px, no console errors, existing site intact, production build passes, desktop and mobile screenshots inspected.
- S11 No real client data, no real payments, no external requests from demos; no new third-party framework; vue-element-admin is MIT but Vue-only, so only its dashboard information architecture is used for inspiration, no code is copied.

## Tasks

- T1 (S1,S2,S7,S8,S9,S10) Shared infrastructure: store, shell, registry, runtime, route, catalogue, analytics, contact integration, robots/sitemap, tests — inline
- T2 (S3,S4) Ember & Olive — delegated writer (parallel units)
- T3 (S3,S5) AUREL — delegated writer (parallel units)
- T4 (S3,S6) VANTA — delegated writer (parallel units)
- T5 (S1) `/experience` landing and navigation entry points — inline
- T6 (S10) QA: Playwright flows, screenshots, build — inline + per-action workers

Route declaration: T2–T4 are three independent units of behaviour with disjoint edit surfaces (`app/demo/apps/<slug>/`), each several hundred lines, launched together (Writer trigger a). T1/T5/T6 inline.

## Log

- L1 (2026-12-17, user, verbatim summary key strings): "Act as a senior creative director ... transform abwebstudio.com.au into an interactive showcase ... Do not create another removals or transport demo ... Create a premium section called "Experience Our Work" ... Ember & Olive ... AUREL Property Group ... VANTA Objects ... "Don't Just Look. Try It." ... "Explore the websites, applications and business systems we build. Real interactions. Working features. No signup required." ... Create a separate development branch and provide a working preview before production deployment."
- Note: the request says "black, gold and ruby"; the repo's permanent design is teal-black + champagne with a ruby CTA colour, which is what is preserved.
