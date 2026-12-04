# Lead measurement plan

Prepared 4 December 2026 for owner review. It describes what the existing first-party analytics can and cannot report, gives read-only queries, and specifies an internal dashboard. **Nothing here adds tracking, identifiers or paid infrastructure.** Building the dashboard needs owner approval (§6).

## 1. What is recorded today

Source: `app/web-vitals.tsx` (browser), `app/api/analytics/route.ts`, `app/lib/analytics-labels.ts` and `app/lib/analytics-vocabulary.ts` (server screens), stored in ClickHouse `default.web_events` (180-day TTL).

| Event | Fired when | Stored label (closed vocabulary) |
|---|---|---|
| `page_view` | Each route change. Only the landing view carries attribution. | `ref:<known source or client:slug or other>` and `utm_source/medium/campaign` from fixed lists; campaign names only if listed in `APPROVED_CAMPAIGNS`, otherwise `unlisted` |
| `form_start` | First interaction with an enquiry form | `contact_form` |
| `project_enquiry` | After `/api/contact` accepted a submission | `contact_form` |
| `cta_click` | Click on a tracked link | `phone`, `email`, `whatsapp`, `project_cta` (any `/contact` or `#contact` link, with or without `?service=`), `studio_entry`, `portfolio:<registered slug>`, `outbound:<category>` |
| `web_vital` | Core Web Vitals from real browsers | metric name and value |

Paths are stored only when they are registered routes, without query string or fragment (`analyticsPath`). The `?service=` value used by service and case-study enquiry buttons is therefore never stored; a browser test and `tests/analytics-labels.test.mjs` pin this.

Visitors with Do Not Track or Global Privacy Control send nothing.

## 2. What the numbers mean (read before reporting)

- **Every figure is an event count.** There is no visitor, session or cookie identifier, by design. "10 form starts" can be one person starting three times on two days.
- **Ratios are event ratios.** `project_enquiry / form_start` over a period is "delivered enquiries per form-start event", not a conversion rate per visitor or per session. Do not label it as a conversion rate.
- **A delivered enquiry is not a qualified lead.** `project_enquiry` means the form was accepted and the email sent. Whether it was a genuine, in-scope prospect is known only from the inbox. Qualification must be recorded outside analytics (§5).
- **Attribution is landing-only.** A campaign or referrer is recorded on the landing `page_view` and cannot be joined to a later enquiry. Channels can be compared by landing volume, not by leads or cost per lead.
- **Phone, WhatsApp and email clicks are intentions**, not completed contacts. A click on `tel:` on desktop may do nothing.
- **Bots and test traffic.** Lighthouse and bots that run JavaScript can appear. One known window is excluded from all twelve queries (pinned by `tests/analytics-queries.test.mjs`): the Phase 2 production Lighthouse baseline, 2026-12-04 01:18–01:46 UTC, which received 375 HTTP 204 responses from 125 page loads, mostly `page_view` and `web_vital`. A 204 shows the request was accepted, not that every event was stored. The stored `user_agent` does not mark them (the runs sent standard emulated Chrome 158 strings with no Lighthouse marker), so the whole 29-minute window is dropped, including any genuine visits in it; the stored records are kept. Later QA blocks `/api/analytics` before navigation, and `playwright.config.mjs` now refuses to run the browser suite against the production host unless `QA_ALLOW_PRODUCTION=1` is set for a spec that blocks writes itself.

## 3. Reports (all in `docs/analytics-queries.sql`, SELECT only)

| Need | Query | Unit |
|---|---|---|
| Daily page views, form starts, delivered enquiries, phone, WhatsApp, email, enquiry-CTA clicks | 8 (and 1) | events per Sydney day |
| Form starts vs delivered enquiries by page | 3 | event ratio |
| Service enquiry buttons by page group (service, landing, case study, guide) | 9 | clicks |
| Portfolio interactions: case-study opens and client live-site visits per project | 10 | clicks |
| Studio entries and Studio page views per week | 12 (and 7) | events |
| Approved campaign landings per week | 11 (and 5) | landing views |
| Traffic sources | 4 | landing views |
| CTA performance by label and page | 6 | clicks |

Run them in the ClickHouse console with a read-only user (§6). Report each number with its period and unit.

## 4. What this model cannot do (and should not be made to do)

It cannot count unique visitors, sessions, returning visitors, multi-touch journeys or cost per lead, and it cannot tell which campaign produced an enquiry. Adding a cookie, fingerprint, IP hash or persistent identifier would change the privacy position the site was built on and is **not proposed**. If campaign-to-enquiry attribution becomes essential, the privacy-preserving option is a voluntary "How did you hear about us?" field on the enquiry form, with fixed choices, stored only in the enquiry email. That is a product decision for the owner.

## 5. Qualified-lead log (manual, outside analytics)

Keep a private spreadsheet (owner's Google Drive), one row per real enquiry, filled from the inbox: date received, channel (form / phone / WhatsApp / email), service asked about, budget band chosen, qualified (yes / no / spam), reason if not, quoted (yes / no), won (yes / no), value. No visitor data is copied into it. Monthly, compare its count of form enquiries with query 8's `delivered_enquiries` as a sanity check.

## 6. Internal dashboard specification (proposal — not built)

**Goal.** A weekly view of queries 8–12 for the owner only.

**Recommended option: no new infrastructure.** Save queries 8–12 as saved queries in the existing ClickHouse Cloud console, run by a dedicated **read-only** database user (`GRANT SELECT ON default.web_events`), with console access limited to the owner's account. Cost: none beyond the current service.

**Alternative, only if the owner wants it in the website.** A server-rendered `/internal/leads` route that:

- is excluded from the sitemap, `robots.txt` disallowed and sent with `X-Robots-Tag: noindex`;
- requires authentication that does not exist in the site today (for example Vercel Deployment Protection on a separate project, or an identity provider). **The current site has no authentication, so this option must not be built until an approved mechanism exists**;
- queries ClickHouse server-side with the read-only credential from an environment variable, never sent to the browser;
- shows only aggregates (no row-level events), with the units and caveats from §2 printed beside each chart;
- never renders personal data, because none is stored.

**Not proposed:** a public stats page, third-party analytics scripts, session replay, or any paid analytics product.

## 7. Owner decisions

1. Approve campaign names before any campaign link is used (`docs/marketing-campaign-strategy.md` §2); until then campaigns record as `unlisted`.
2. Choose the dashboard option in §6 (recommended: saved queries + read-only user).
3. Decide whether to add the optional "How did you hear about us?" enquiry field (§4).
