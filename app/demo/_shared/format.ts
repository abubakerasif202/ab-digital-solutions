/** Formatting helpers shared by the demos. Australian English, AUD, Sydney time. */

const TIME_ZONE = "Australia/Sydney";

const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 2 });
const moneyWhole = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", notation: "compact", maximumFractionDigits: 1 });
const integer = new Intl.NumberFormat("en-AU");

/** $1,234.50 */
export const aud = (value: number) => money.format(value);
/** $1,235 */
export const audWhole = (value: number) => moneyWhole.format(value);
/** $1.2K, $3.4M */
export const audCompact = (value: number) => compact.format(value);
export const count = (value: number) => integer.format(value);
export const percent = (value: number, digits = 0) => `${value.toFixed(digits)}%`;

const timeFormat = new Intl.DateTimeFormat("en-AU", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TIME_ZONE });
const dayFormat = new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short", timeZone: TIME_ZONE });
const longDayFormat = new Intl.DateTimeFormat("en-AU", { weekday: "long", day: "numeric", month: "long", timeZone: TIME_ZONE });
const dateTimeFormat = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TIME_ZONE });

/** 6:30 pm */
export const timeOf = (when: number | Date) => timeFormat.format(when).replace(" am", " am").replace(" pm", " pm");
/** Fri 18 Dec */
export const dayOf = (when: number | Date) => dayFormat.format(when);
/** Friday 18 December */
export const longDayOf = (when: number | Date) => longDayFormat.format(when);
/** 18 Dec, 6:30 pm */
export const dateTimeOf = (when: number | Date) => dateTimeFormat.format(when);

/** "just now", "5 min ago", "2 h ago", otherwise a date. */
export function ago(when: number, now = Date.now()) {
  const seconds = Math.max(0, Math.round((now - when) / 1000));
  if (seconds < 45) return "just now";
  if (seconds < 3600) return `${Math.max(1, Math.round(seconds / 60))} min ago`;
  if (seconds < 86_400) return `${Math.round(seconds / 3600)} h ago`;
  return dayOf(when);
}

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

let counter = 0;
/** A short unique id, e.g. uid("ord") -> "ord-k3j9x2-1". */
export function uid(prefix: string) {
  counter += 1;
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${counter}`;
}

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/** Start of the current Sydney-independent local day, used to anchor seeded dates. */
export function startOfToday() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now.getTime();
}

export const DAY = 86_400_000;
export const HOUR = 3_600_000;
export const MINUTE = 60_000;
