/** Labels for first-party analytics events. Pure functions so they can be unit tested. */

const MAX_LABEL_LENGTH = 160;
const CAMPAIGN_VALUE_LENGTH = 40;
/** Five or more digits anywhere (separators ignored) can be a phone number or an account id. */
const MAX_DIGITS = 4;
const REDACTED = "redacted";
const OTHER = "other";
const UNLISTED = "unlisted";

/**
 * Campaign names the owner has approved for reporting. UTM values are free text that anyone
 * can put in a link, so no filter can prove a name is not personal ("john_smith"). Only names
 * listed here are stored; any other campaign is recorded as "unlisted". Add a lower-case name
 * here before using it in a link, for example "spring-2027".
 */
export const APPROVED_CAMPAIGNS: readonly string[] = ["gbp", "gbp-booking"];

/** Traffic sources stored as given; any other source is recorded as "other". */
const KNOWN_SOURCES = new Set([
  "google", "bing", "duckduckgo", "yahoo", "ecosia", "chatgpt", "perplexity", "copilot", "gemini",
  "facebook", "instagram", "linkedin", "tiktok", "youtube", "x", "twitter", "pinterest", "reddit",
  "threads", "whatsapp", "messenger", "email", "newsletter", "gbp", "google_business_profile",
  "qr", "print", "flyer", "business_card", "referral", "partner", "directory",
]);
/** Standard channel names; any other medium is recorded as "other". */
const KNOWN_MEDIUMS = new Set([
  "cpc", "ppc", "cpm", "paid", "paid_search", "paid_social", "paidsocial", "social", "organic",
  "email", "newsletter", "referral", "display", "banner", "affiliate", "partner", "sms", "qr",
  "print", "video", "local", "gbp", "directory",
]);
/** Second-level registries under which the registrable domain has three labels. */
const SECOND_LEVEL_SUFFIXES = new Set([
  "com.au", "net.au", "org.au", "edu.au", "gov.au", "asn.au", "id.au",
  "co.uk", "org.uk", "ac.uk", "gov.uk", "co.nz", "net.nz", "org.nz", "govt.nz",
  "com.br", "co.in", "co.jp", "com.sg", "com.my", "co.za", "com.cn", "com.hk",
]);
const PRIVATE_SUFFIXES = /\.(local|localhost|internal|intranet|lan|home|corp|test|invalid|example)$/i;

const digitCount = (value: string) => value.replace(/\D/g, "").length;

/**
 * True when a value could carry contact details or a credential: spaces, "@", "+", markup,
 * five or more digits in total, an over-long value, or a long unbroken token.
 */
function looksPersonal(value: string) {
  return (
    value.length > CAMPAIGN_VALUE_LENGTH ||
    /[^A-Za-z0-9._-]/.test(value) ||
    digitCount(value) > MAX_DIGITS ||
    value.split(/[._-]/).some((segment) => segment.length >= 20)
  );
}

/** Maps a raw UTM value onto a closed vocabulary: known values, the fallback, or "redacted". */
function vocabularyValue(raw: string | null, known: ReadonlySet<string>, fallback: string) {
  const value = (raw ?? "").trim();
  if (!value) return "";
  if (looksPersonal(value)) return REDACTED;
  const normalised = value.toLowerCase();
  if (normalised === REDACTED || normalised === fallback) return normalised;
  return known.has(normalised) ? normalised : fallback;
}

/**
 * Reduces a referrer to its registrable domain (mail.client.com.au -> client.com.au), so
 * personal subdomains are not stored. IP addresses and single-label or internal hosts are
 * recorded only as "private"; a domain that could carry a phone number as "redacted".
 */
function referrerDomain(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (host === "private" || host === REDACTED) return host;
  if (!host.includes(".") || host.includes(":") || /^[\d.]+$/.test(host) || PRIVATE_SUFFIXES.test(host)) {
    return "private";
  }
  if (!/^[a-z0-9.-]+$/.test(host)) return REDACTED;
  const labels = host.split(".");
  const size = SECOND_LEVEL_SUFFIXES.has(labels.slice(-2).join(".")) ? 3 : 2;
  const domain = labels.slice(-size).join(".");
  return digitCount(domain) > MAX_DIGITS ? REDACTED : domain;
}

function attributionParts(
  pairs: Iterable<[string, string]>,
  approvedCampaigns: readonly string[],
) {
  const values = new Map<string, string>();
  const campaigns = new Set(approvedCampaigns.map((name) => name.toLowerCase()));
  for (const [key, raw] of pairs) {
    if (values.has(key)) continue;
    let value = "";
    if (key === "ref") value = raw ? referrerDomain(raw) : "";
    else if (key === "utm_source") value = vocabularyValue(raw, KNOWN_SOURCES, OTHER);
    else if (key === "utm_medium") value = vocabularyValue(raw, KNOWN_MEDIUMS, OTHER);
    else if (key === "utm_campaign") value = vocabularyValue(raw, campaigns, UNLISTED);
    if (value) values.set(key, value);
  }
  return ["ref", "utm_source", "utm_medium", "utm_campaign"]
    .filter((key) => values.has(key))
    .map((key) => `${key}:${values.get(key)}`)
    .join("|")
    .slice(0, MAX_LABEL_LENGTH);
}

/**
 * Describes where a landing visit came from: the external referrer's registrable domain
 * (never its path, query or subdomain) and the standard campaign parameters, each mapped onto
 * a closed vocabulary. Returns "" when there is nothing to record.
 */
export function attributionLabel(
  referrer: string,
  search: string,
  origin: string,
  approvedCampaigns: readonly string[] = APPROVED_CAMPAIGNS,
) {
  const pairs: [string, string][] = [];
  if (referrer) {
    try {
      const referrerUrl = new URL(referrer);
      if (referrerUrl.origin !== new URL(origin).origin && /^https?:$/.test(referrerUrl.protocol)) {
        pairs.push(["ref", referrerUrl.hostname]);
      }
    } catch {
      // An unparseable referrer is simply not recorded.
    }
  }
  const params = new URLSearchParams(search);
  for (const key of ["utm_source", "utm_medium", "utm_campaign"]) pairs.push([key, params.get(key) ?? ""]);
  return attributionParts(pairs, approvedCampaigns);
}

// demo:<kind>:<slug> for launches, admin visits and enquiry clicks; demo:<kind>:<slug>:<id> for a named
// feature or completed workflow. The slug is checked against the demo catalogue when stored.
const CTA_LABEL = /^(phone|email|whatsapp|project_cta|studio_entry|portfolio:[a-z0-9-]{1,80}|outbound:[a-z0-9.-]{1,200}|demo:(?:launch|admin|enquiry):[a-z0-9-]{1,40}|demo:(?:feature|complete):[a-z0-9-]{1,40}:[a-z0-9-]{1,40})$/;

const PORTFOLIO_VIEW_LABEL = /^(?:portfolio_section|portfolio_index|portfolio:[a-z0-9-]{1,80})$/;
const PRICING_VIEW_LABEL = /^(?:pricing_section|pricing_guide)$/;

/**
 * Server-side screen for a label posted to /api/analytics. The browser already builds safe
 * labels, but anyone can post to the endpoint, so only each event's own vocabulary is stored.
 */
export function sanitizeLabel(eventName: string, label: string, approvedCampaigns: readonly string[] = APPROVED_CAMPAIGNS) {
  const value = label.trim();
  if (!value) return "";
  switch (eventName) {
    case "form_start":
    case "project_enquiry":
    case "quote_form_error":
      return value === "contact_form" ? value : "";
    case "portfolio_view":
      return PORTFOLIO_VIEW_LABEL.test(value) && digitCount(value.replace(/^portfolio:/, "")) <= MAX_DIGITS ? value : "";
    case "pricing_view":
      return PRICING_VIEW_LABEL.test(value) ? value : "";
    case "cta_click":
      return CTA_LABEL.test(value) && digitCount(value.replace(/^portfolio:/, "")) <= MAX_DIGITS ? value : "";
    case "page_view": {
      const pairs = value.split("|").map((part): [string, string] => {
        const separator = part.indexOf(":");
        return separator > 0 ? [part.slice(0, separator), part.slice(separator + 1)] : ["", ""];
      });
      return attributionParts(pairs, approvedCampaigns);
    }
    default:
      return "";
  }
}

/** Classifies a clicked link into a conversion label, or "" when the click is not tracked. */
export function linkLabel(rawHref: string, resolvedHref: string, origin: string) {
  if (rawHref.startsWith("tel:")) return "phone";
  if (rawHref.startsWith("mailto:")) return "email";
  if (rawHref.startsWith("https://wa.me/")) return "whatsapp";

  let url: URL;
  try {
    url = new URL(resolvedHref, origin);
  } catch {
    return "";
  }

  if (url.origin !== new URL(origin).origin) return `outbound:${url.hostname}`;
  if (url.pathname === "/contact" || url.hash === "#contact" || url.hash === "#project-enquiry") return "project_cta";
  if (url.pathname === "/studio") return "studio_entry";
  if (url.pathname.startsWith("/work/")) return `portfolio:${url.pathname.split("/")[2]}`;
  return "";
}
