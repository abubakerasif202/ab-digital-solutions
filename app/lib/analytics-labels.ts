/** Labels for first-party analytics events. Pure functions so they can be unit tested. */

const MAX_LABEL_LENGTH = 160;
const CAMPAIGN_KEYS = ["utm_source", "utm_medium", "utm_campaign"] as const;
const CAMPAIGN_VALUE_LENGTH = 40;
const REDACTED = "redacted";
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

/**
 * Campaign values are free text that anyone can put in a link. Character filtering is not
 * enough: "Jane Doe" filters to "JaneDoe". A value is kept only when it looks like a campaign
 * name; anything resembling contact details, a name with spaces or a token is replaced.
 */
function campaignValue(raw: string | null) {
  const value = (raw ?? "").trim();
  if (!value) return "";
  const looksPersonal =
    value.length > CAMPAIGN_VALUE_LENGTH ||
    /[^A-Za-z0-9._-]/.test(value) || // spaces, @, +, markup, percent-encoding residue
    /\d{6,}/.test(value) || // phone numbers, account or order ids
    value.split(/[._-]/).some((segment) => segment.length >= 20); // tokens, hashes, JWTs
  return looksPersonal ? REDACTED : value.toLowerCase();
}

function mediumValue(raw: string | null) {
  const value = campaignValue(raw);
  if (!value || value === REDACTED) return value;
  return KNOWN_MEDIUMS.has(value) ? value : "other";
}

/**
 * Reduces a referrer to its registrable domain (mail.client.com.au -> client.com.au), so
 * personal subdomains are not stored. IP addresses and single-label or internal hosts are
 * recorded only as "private".
 */
function referrerDomain(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (!host.includes(".") || host.includes(":") || /^[\d.]+$/.test(host) || PRIVATE_SUFFIXES.test(host)) {
    return "private";
  }
  const labels = host.split(".");
  const size = SECOND_LEVEL_SUFFIXES.has(labels.slice(-2).join(".")) ? 3 : 2;
  return labels.slice(-size).join(".");
}

/**
 * Describes where a landing visit came from: the external referrer's registrable domain
 * (never its path, query or subdomain) and the standard campaign parameters. Returns "" when
 * there is nothing to record.
 */
export function attributionLabel(referrer: string, search: string, origin: string) {
  const parts: string[] = [];

  if (referrer) {
    try {
      const referrerUrl = new URL(referrer);
      if (referrerUrl.origin !== new URL(origin).origin && /^https?:$/.test(referrerUrl.protocol)) {
        parts.push(`ref:${referrerDomain(referrerUrl.hostname)}`);
      }
    } catch {
      // An unparseable referrer is simply not recorded.
    }
  }

  const params = new URLSearchParams(search);
  for (const key of CAMPAIGN_KEYS) {
    const value = key === "utm_medium" ? mediumValue(params.get(key)) : campaignValue(params.get(key));
    if (value) parts.push(`${key}:${value}`);
  }

  return parts.join("|").slice(0, MAX_LABEL_LENGTH);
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
  if (url.pathname === "/contact" || url.hash === "#contact") return "project_cta";
  if (url.pathname === "/studio") return "studio_entry";
  if (url.pathname.startsWith("/work/")) return `portfolio:${url.pathname.split("/")[2]}`;
  return "";
}
