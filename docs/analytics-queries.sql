-- Read-only reporting queries for the first-party analytics table (scripts/clickhouse-init.mjs).
-- Replace default.web_events if CLICKHOUSE_DATABASE / CLICKHOUSE_TABLE differ. SELECT only.
--
-- Data model limits — read before interpreting any number:
--   * Events carry no session, visitor or cookie identifier. Counts are EVENT counts, not
--     people or sessions. A "conversion rate" below is a ratio of event counts over the same
--     period, never a per-session conversion rate.
--   * Attribution is recorded only on the landing page_view (label "ref:<source>|utm_...").
--     Referrers are stored as a known source (google, bing, linkedin...), "client:<project-slug>",
--     "other", "private" or "redacted", never as a raw domain.
--     It cannot be joined to a later enquiry; compare channels by landing volume only.
--   * Visitors with Do Not Track or Global Privacy Control send nothing, and the table keeps
--     180 days (TTL). Lighthouse and bots that run JavaScript may appear as page_view events.
--   * Known test traffic: the Phase 2 production Lighthouse baseline was not blocked from
--     /api/analytics and received 375 HTTP 204 responses between 2026-12-04 01:18 and 01:46 UTC
--     (125 page loads, mostly page_view and web_vital). A 204 means the request was accepted, not
--     that every event was stored. The user_agent column is stored, but those runs sent Lighthouse's
--     standard emulated Chrome 158 strings (Android "moto g power (2022)" and macOS), with no
--     Lighthouse marker, so it cannot separate test from real events. Every query below
--     drops the whole window (to 01:47 exclusive); genuine visitor events in those 29 minutes are
--     dropped too. The records themselves are kept. Later QA blocks the endpoint before navigation.
--   * Labels: form_start "contact_form"; project_enquiry "contact_form"; cta_click "phone",
--     "email", "whatsapp", "project_cta", "studio_entry", "portfolio:<registered project slug>",
--     "outbound:<category>" (a known destination, "client:<project-slug>" or "other").

-- 1. Daily enquiries and form starts (Sydney time).
SELECT
  toDate(event_time, 'Australia/Sydney') AS day,
  countIf(event_name = 'form_start') AS form_starts,
  countIf(event_name = 'project_enquiry') AS enquiries,
  countIf(event_name = 'cta_click' AND label = 'phone') AS phone_clicks,
  countIf(event_name = 'cta_click' AND label = 'whatsapp') AS whatsapp_clicks,
  countIf(event_name = 'cta_click' AND label = 'email') AS email_clicks
FROM default.web_events
WHERE event_time >= now() - INTERVAL 30 DAY
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY day
ORDER BY day;

-- 2. Landing-page performance: landing views (the page_view that carries attribution or is
--    the first of a visit cannot be told apart for direct visits, so this counts all views)
--    next to enquiries and contact clicks made on that path.
SELECT
  path,
  countIf(event_name = 'page_view') AS page_views,
  countIf(event_name = 'form_start') AS form_starts,
  countIf(event_name = 'project_enquiry') AS enquiries,
  countIf(event_name = 'cta_click' AND label IN ('phone', 'whatsapp', 'email')) AS contact_clicks,
  countIf(event_name = 'cta_click' AND label = 'project_cta') AS enquiry_cta_clicks
FROM default.web_events
WHERE event_time >= now() - INTERVAL 30 DAY
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY path
ORDER BY page_views DESC
LIMIT 50;

-- 3. Form starts versus delivered enquiries, by page (event ratio, not a per-person rate).
SELECT
  path,
  countIf(event_name = 'form_start') AS form_starts,
  countIf(event_name = 'project_enquiry') AS enquiries,
  round(enquiries / nullIf(form_starts, 0), 3) AS enquiries_per_form_start
FROM default.web_events
WHERE event_time >= now() - INTERVAL 90 DAY
  AND event_name IN ('form_start', 'project_enquiry')
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY path
ORDER BY form_starts DESC;

-- 4. Traffic sources: attributed landing views by referrer domain. Direct visits and later
--    page views both have an empty label, so direct traffic cannot be counted separately.
SELECT
  if(match(label, '(^|\\|)ref:'), extract(label, 'ref:([^|]+)'), 'campaign link, no referrer') AS referrer,
  count() AS landing_views
FROM default.web_events
WHERE event_time >= now() - INTERVAL 30 DAY
  AND event_name = 'page_view'
  AND label != ''
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY referrer
ORDER BY landing_views DESC;

-- 5. Campaign attribution: landing views by utm_source / utm_medium / utm_campaign.
SELECT
  extract(label, 'utm_source:([^|]+)') AS source,
  extract(label, 'utm_medium:([^|]+)') AS medium,
  extract(label, 'utm_campaign:([^|]+)') AS campaign,
  count() AS landing_views
FROM default.web_events
WHERE event_time >= now() - INTERVAL 90 DAY
  AND event_name = 'page_view'
  AND label LIKE '%utm_%'
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY source, medium, campaign
ORDER BY landing_views DESC;

-- 6. CTA performance by label and page.
SELECT
  label,
  path,
  count() AS clicks
FROM default.web_events
WHERE event_time >= now() - INTERVAL 30 DAY
  AND event_name = 'cta_click'
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY label, path
ORDER BY clicks DESC
LIMIT 100;

-- 7. Studio engagement: entrance clicks from other pages, Studio page views, and contact
--    actions taken on /studio (enquiry CTA, phone, WhatsApp, email, delivered enquiries).
SELECT
  toStartOfWeek(event_time, 1, 'Australia/Sydney') AS week,
  countIf(event_name = 'cta_click' AND label = 'studio_entry') AS studio_entry_clicks,
  countIf(event_name = 'page_view' AND path = '/studio') AS studio_views,
  countIf(path = '/studio' AND event_name = 'cta_click' AND label IN ('project_cta', 'phone', 'whatsapp', 'email')) AS studio_contact_clicks,
  countIf(path = '/studio' AND event_name = 'project_enquiry') AS studio_enquiries
FROM default.web_events
WHERE event_time >= now() - INTERVAL 90 DAY
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY week
ORDER BY week;

-- ---------------------------------------------------------------------------------------------
-- Phase 3 reports (docs/lead-measurement-plan.md). Same limits as above: event counts only.
-- Like queries 1 to 7, each excludes the known test window on 2026-12-04 (01:18-01:46 UTC).
-- ---------------------------------------------------------------------------------------------

-- 8. Daily lead-funnel event counts (Sydney days): page views, form starts, delivered enquiries
--    and each contact channel. project_enquiry fires only after /api/contact accepted the form.
SELECT
  toDate(event_time, 'Australia/Sydney') AS day,
  countIf(event_name = 'page_view') AS page_views,
  countIf(event_name = 'form_start') AS form_starts,
  countIf(event_name = 'project_enquiry') AS delivered_enquiries,
  countIf(event_name = 'cta_click' AND label = 'phone') AS phone_clicks,
  countIf(event_name = 'cta_click' AND label = 'whatsapp') AS whatsapp_clicks,
  countIf(event_name = 'cta_click' AND label = 'email') AS email_clicks,
  countIf(event_name = 'cta_click' AND label = 'project_cta') AS enquiry_cta_clicks
FROM default.web_events
WHERE event_time >= now() - INTERVAL 30 DAY
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY day
ORDER BY day;

-- 9. Service enquiry buttons: enquiry-CTA clicks by the page they were clicked on, for service,
--    landing and case-study pages. The chosen service itself is never stored (it is a query string).
SELECT
  multiIf(path LIKE '/services/%', 'service or landing page', path LIKE '/work/%', 'case study', path LIKE '/guides/%', 'guide', path) AS page_group,
  path,
  count() AS enquiry_cta_clicks
FROM default.web_events
WHERE event_time >= now() - INTERVAL 90 DAY
  AND event_name = 'cta_click' AND label = 'project_cta'
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY page_group, path
ORDER BY enquiry_cta_clicks DESC;

-- 10. Portfolio interactions: clicks into a case study (portfolio:<slug>) and out to a client's
--     live site (outbound:client:<slug>), per project.
SELECT
  replaceRegexpOne(label, '^(portfolio:|outbound:client:)', '') AS project,
  countIf(startsWith(label, 'portfolio:')) AS case_study_opens,
  countIf(startsWith(label, 'outbound:client:')) AS live_site_visits
FROM default.web_events
WHERE event_time >= now() - INTERVAL 90 DAY
  AND event_name = 'cta_click'
  AND (startsWith(label, 'portfolio:') OR startsWith(label, 'outbound:client:'))
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY project
ORDER BY case_study_opens + live_site_visits DESC;

-- 11. Approved campaign landings by week. Only names in APPROVED_CAMPAIGNS are stored; every
--     other campaign appears as "unlisted". Landing views only: a campaign visit cannot be
--     joined to a later enquiry, so this is not cost per lead.
SELECT
  toStartOfWeek(event_time, 1, 'Australia/Sydney') AS week,
  extract(label, 'utm_campaign:([^|]+)') AS campaign,
  extract(label, 'utm_source:([^|]+)') AS source,
  extract(label, 'utm_medium:([^|]+)') AS medium,
  count() AS landing_views
FROM default.web_events
WHERE event_time >= now() - INTERVAL 90 DAY
  AND event_name = 'page_view'
  AND label LIKE '%utm_campaign:%'
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY week, campaign, source, medium
ORDER BY week, landing_views DESC;

-- 12. Studio entries per week: entrance clicks and Studio page views (event counts, not visitors).
SELECT
  toStartOfWeek(event_time, 1, 'Australia/Sydney') AS week,
  countIf(event_name = 'cta_click' AND label = 'studio_entry') AS studio_entry_clicks,
  countIf(event_name = 'page_view' AND path = '/studio') AS studio_page_views
FROM default.web_events
WHERE event_time >= now() - INTERVAL 90 DAY
  AND NOT (event_time >= toDateTime('2026-12-04 01:18:00', 'UTC') AND event_time < toDateTime('2026-12-04 01:47:00', 'UTC'))
GROUP BY week
ORDER BY week;
