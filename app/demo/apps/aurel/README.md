# AUREL Property Group demo (`aurel`)

Luxury real-estate demo: a public site (customer view) and a pipeline-first agent CRM (admin view).
All data is fictional, lives in `localStorage` (store id `aurel`, cross-tab synced) and nothing is sent anywhere.

## Layout

- `index.tsx` root (`AurelApp`, `resetDemo`), lifted route, filters and CRM navigation.
- `types.ts`, `dates.ts`, `search.ts`, `crm.ts`, `data.ts`, `seed.ts`, `logic.ts`, `store.ts` pure, React-free logic (tested).
- `art/` procedural SVG imagery (exteriors, interiors, per-listing parameters). No photos.
- `customer/` hero, buy, property, gallery and lightbox, saved and compare, sell, agents, dialogs.
- `admin/` pipeline, leads and drawer, properties, calendar, inbox, performance, analytics, commission, charts.
- `ui/` focus-trapped `Dialog`, form fields. `nav.ts` shared route and tab types.

## Screens

Customer: Home (hero search with suburb autocomplete, featured), Buy (suburb chips, filters, sort, grid or list, live count, empty state),
Property (crossfading Ken-Burns gallery, keyboard lightbox, facts, agent, inspection times, locality sketch, repayment estimator, similar),
Saved (up to 3 side-by-side), Sell (appraisal request), Agents ("Ask" an agent).
Admin: Pipeline (6 stages, drag or menu), Leads (table or cards, drawer), Properties (status, price, featured, add listing),
Calendar (week grid or day list, create, reschedule, cancel, conflicts), Inbox, Agents (leaderboard), Analytics, Commission.

## Signature click path

1. Customer, Buy, open any listing, "Book an inspection". Pick a listed time (or "Private inspection" plus date and time).
2. Enter name, email and phone, "Confirm inspection". A booking reference (`AUR-20xx`) is shown.
3. "See it in the agent's calendar" switches to the CRM calendar on that day, focuses and pulses the booked event in the agent's colour.
4. The same booking created a lead (Leads, badge), a deal in Pipeline "Inspection booked" and an unread Inbox message (badge).
5. "View public site" in the CRM rail (or "Back to the public site" in the dialog) returns to the customer view.

## Tracking ids

Features (first use): `search-filter`, `favourite`, `compare`, `repayment-estimator`, `enquiry`, `inspection-booking`, `pipeline-drag`,
`pipeline-move`, `lead-detail`, `lead-convert`, `price-edit`, `add-listing`, `listing-status`, `calendar-create`, `calendar-reschedule`,
`calendar-cancel`, `inbox-read`, `inbox-reply`, `inbox-convert`, `commission-settings`. Complete: `inspection-booked`, `enquiry-sent`.

## data-testid reference

| Area | Test ids |
| --- | --- |
| Customer nav | `nav-buy`, `nav-sell`, `nav-agents`, `nav-saved`, `saved-badge`, `open-crm` |
| Search | `hero-search-input`, `hero-search-submit`, `filter-query`, `filter-type`, `filter-max`, `filter-beds`, `filter-sort`, `result-count`, `layout-grid`, `layout-list`, `reset-filters`, `suburb-chip-<suburb>` |
| Listing | `listing-card-<id>`, `listing-open-<id>`, `favourite-<id>`, `compare-<id>`, `compare-open`, `gallery-open`, `gallery-thumb-<n>`, `lightbox` |
| Property actions | `book-inspection`, `enquire`, `ask-agent`, `est-price`, `est-deposit`, `est-rate`, `est-payment`, `est-interest` |
| Booking | `book-dialog`, `book-mode-open`, `book-mode-private`, `book-date`, `slot-<ms>`, `book-name`, `book-email`, `book-phone`, `book-inspection-submit`, `booking-confirmation`, `booking-ref`, `see-in-calendar`, `back-to-site` |
| Enquiry | `enquiry-name`, `enquiry-email`, `enquiry-phone`, `enquiry-message`, `enquiry-submit`, `enquiry-sent` |
| Admin | `admin-tab-<pipeline\|leads\|properties\|calendar\|inbox\|agents\|analytics\|commission>`, `badge-inbox`, `badge-leads`, `back-to-public` |
| Pipeline | `pipeline-card-<dealId>`, `pipeline-move-<dealId>`, `pipeline-col-<stage>`, `pipeline-agent-filter`, `pipeline-totals` |
| Leads | `lead-row-<id>`, `leads-search`, `leads-status`, `leads-count`, `lead-drawer`, `lead-convert`, `lead-lost`, `lead-note-add` |
| Properties | `add-listing`, `add-listing-submit`, `property-row-<id>`, `status-<id>`, `price-input-<id>`, `price-save-<id>`, `featured-<id>` |
| Calendar | `crm-inspection-<eventId>`, `cal-prev`, `cal-next`, `cal-today`, `cal-new`, `cal-agent`, `event-dialog`, `resched-submit`, `cancel-event` |
| Inbox | `thread-<id>`, `inbox-unread`, `thread-toggle-unread`, `thread-convert`, `reply-input`, `reply-send` |
| Commission | `com-rate`, `com-split`, `com-gst`, `com-forecast` |

## Tests

`node --experimental-strip-types --import ./tests/register-ts-hooks.mjs --test tests/demo-aurel.test.mjs` (15 tests: seed, search, repayment maths,
validation, booking effects and conflicts, enquiries, pipeline moves, inbox, calendar, commission, listing admin).

## Known limitations

- UI was linted and type-checked but not exercised in a browser here (no dev server was allowed); do a visual pass at 360, 768 and 1440 px.
- Locality map and imagery are illustrative sketches, not real maps or photos.
- Drag-and-drop uses HTML5 DnD (no touch drag); touch and keyboard use the per-card stage menu.
- Times use the visitor's local timezone; seeded slots are relative to first load. Calendar shows 8:00 to 19:00.
- Mortgage figures are estimates only and exclude stamp duty, fees and offset accounts.
