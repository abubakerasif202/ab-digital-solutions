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
GROUP BY week
ORDER BY week;
