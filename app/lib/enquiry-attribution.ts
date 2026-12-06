/**
 * Campaign details carried with an enquiry: which tagged link brought the visitor and which page they
 * landed on. They travel only in the enquiry notification, never to analytics (see analytics-labels.ts
 * for the stricter measurement vocabulary). Pure functions, used by both the browser and the API route.
 */

export type EnquiryAttribution = Partial<Record<"source" | "medium" | "campaign" | "content" | "term" | "landingPage", string>>;

const STORAGE_KEY = "ab:attribution";
const MAX_VALUE_LENGTH = 80;
const MAX_PATH_LENGTH = 120;

const FIELDS = [
  ["source", "utm_source", "Source"],
  ["medium", "utm_medium", "Medium"],
  ["campaign", "utm_campaign", "Campaign"],
  ["content", "utm_content", "Content"],
  ["term", "utm_term", "Search term"],
] as const;

type AttributionStorage = Pick<Storage, "getItem" | "setItem">;
type PrivacySignals = { doNotTrack?: string | null; globalPrivacyControl?: boolean };

/** Plain words only: no addresses, links, line breaks, markup or long digit runs. */
function cleanValue(raw: unknown) {
  if (typeof raw !== "string") return "";
  const value = raw.trim();
  if (!value || value.length > MAX_VALUE_LENGTH || !/^[A-Za-z0-9 ._+-]+$/.test(value)) return "";
  return value.replace(/\D/g, "").length > 4 ? "" : value;
}

function cleanPath(raw: unknown) {
  if (typeof raw !== "string" || raw.length > MAX_PATH_LENGTH || !/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]*$/.test(raw)) return "";
  return raw.replace(/\D/g, "").length > 4 ? "" : raw;
}

/** Validates untrusted input. Unknown keys and unusable values are dropped, never rejected. */
export function sanitizeAttribution(input: unknown): EnquiryAttribution {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const record = input as Record<string, unknown>;
  const result: EnquiryAttribution = {};
  for (const [key] of FIELDS) {
    const value = cleanValue(record[key]);
    if (value) result[key] = value;
  }
  const landingPage = cleanPath(record.landingPage);
  if (landingPage) result.landingPage = landingPage;
  return result;
}

/** Lines for the enquiry notification; empty when nothing was captured. */
export function attributionLines(attribution: EnquiryAttribution) {
  const labels = [...FIELDS.map(([key, , label]) => [key, label] as const), ["landingPage", "Landing page"] as const];
  return labels.flatMap(([key, label]) => (attribution[key] ? [`${label}: ${attribution[key]}`] : []));
}

const optedOut = (signals: PrivacySignals) => signals.doNotTrack === "1" || Boolean(signals.globalPrivacyControl);

/** Returns nothing when an opt-out signal is on, even if details were stored before it was switched on. */
export function readAttribution(storage: AttributionStorage, signals: PrivacySignals = {}): EnquiryAttribution {
  if (optedOut(signals)) return {};
  try {
    return sanitizeAttribution(JSON.parse(storage.getItem(STORAGE_KEY) ?? "null"));
  } catch {
    return {};
  }
}

const hasCampaign = (attribution: EnquiryAttribution) => FIELDS.some(([key]) => attribution[key]);

/**
 * Remembers the first page of this browser tab session, replaced only when a later arrival carries campaign
 * tags and the stored one had none. Nothing is stored when the browser sends Do Not Track or Global Privacy
 * Control.
 */
export function captureAttribution(
  location: { search: string; pathname: string },
  storage: AttributionStorage,
  signals: PrivacySignals,
) {
  if (optedOut(signals)) return;
  const params = new URLSearchParams(location.search);
  const arrival = sanitizeAttribution({
    ...Object.fromEntries(FIELDS.map(([key, param]) => [key, params.get(param)])),
    landingPage: location.pathname,
  });
  const stored = readAttribution(storage);
  if (hasCampaign(stored) || (stored.landingPage && !hasCampaign(arrival))) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(arrival));
  } catch {
    // Storage can be unavailable (private modes, quotas); the enquiry simply carries no campaign.
  }
}
