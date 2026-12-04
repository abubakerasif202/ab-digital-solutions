/** Labels for first-party analytics events. Pure functions so they can be unit tested. */

const MAX_LABEL_LENGTH = 160;
const CAMPAIGN_KEYS = ["utm_source", "utm_medium", "utm_campaign"] as const;
const CAMPAIGN_VALUE_LENGTH = 40;

/** Keeps only characters that cannot carry markup or contact details. */
function campaignValue(raw: string | null) {
  return (raw ?? "").replace(/[^A-Za-z0-9._-]/g, "").slice(0, CAMPAIGN_VALUE_LENGTH);
}

/**
 * Describes where a landing visit came from: the external referrer host (never its path or
 * query) and the standard campaign parameters. Returns "" when there is nothing to record.
 */
export function attributionLabel(referrer: string, search: string, origin: string) {
  const parts: string[] = [];

  if (referrer) {
    try {
      const referrerUrl = new URL(referrer);
      if (referrerUrl.origin !== new URL(origin).origin && /^https?:$/.test(referrerUrl.protocol)) {
        parts.push(`ref:${referrerUrl.hostname}`);
      }
    } catch {
      // An unparseable referrer is simply not recorded.
    }
  }

  const params = new URLSearchParams(search);
  for (const key of CAMPAIGN_KEYS) {
    const value = campaignValue(params.get(key));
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
