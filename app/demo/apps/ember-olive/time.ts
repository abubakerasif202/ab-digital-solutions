/** Sydney-time helpers. Pure: every function takes the timestamp it needs. */

const TZ = "Australia/Sydney";
const MIN = 60_000;

const fmt = new Intl.DateTimeFormat("en-AU", {
  timeZone: TZ,
  hourCycle: "h23",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  weekday: "short",
});

export interface Parts {
  y: number;
  m: number; // 0-11
  d: number;
  h: number;
  mi: number;
  /** 0 = Sunday */
  wd: number;
}

const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function sydneyParts(ts: number): Parts {
  const out: Record<string, string> = {};
  for (const p of fmt.formatToParts(ts)) out[p.type] = p.value;
  return {
    y: Number(out.year),
    m: Number(out.month) - 1,
    d: Number(out.day),
    h: Number(out.hour) % 24,
    mi: Number(out.minute),
    wd: WD[out.weekday] ?? 0,
  };
}

/** The timestamp of a Sydney wall-clock time. Day/hour overflow is allowed (d + 3, h 25). */
export function sydneyTs(y: number, m: number, d: number, h = 0, mi = 0): number {
  const wall = Date.UTC(y, m, d, h, mi);
  let guess = wall;
  for (let i = 0; i < 3; i += 1) {
    const p = sydneyParts(guess);
    const shown = Date.UTC(p.y, p.m, p.d, p.h, p.mi);
    guess += wall - shown;
  }
  return guess;
}

/** Midnight (Sydney) at the start of today + offset days. */
export function dayStart(now: number, offset = 0): number {
  const p = sydneyParts(now);
  return sydneyTs(p.y, p.m, p.d + offset, 0, 0);
}

export function minutesIntoDay(ts: number): number {
  const p = sydneyParts(ts);
  return p.h * 60 + p.mi;
}

export function hourOf(ts: number): number {
  return sydneyParts(ts).h;
}

/** "5:30 pm" from minutes after midnight. */
export function clockLabel(min: number): string {
  const h24 = Math.floor(min / 60) % 24;
  const m = min % 60;
  const suffix = h24 >= 12 ? "pm" : "am";
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "5:30 pm" for a timestamp in Sydney. */
export function slotLabel(ts: number): string {
  return clockLabel(minutesIntoDay(ts));
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const dayName = (wd: number) => DAY_NAMES[wd] ?? "";

/** "Fri 18 Dec" in Sydney. */
export function shortDay(ts: number): string {
  const p = sydneyParts(ts);
  return `${DAY_NAMES[p.wd].slice(0, 3)} ${p.d} ${MONTHS[p.m]}`;
}

/** Stable key for a Sydney calendar day: 2026-12-18. */
export function dayKey(ts: number): string {
  const p = sydneyParts(ts);
  return `${p.y}-${String(p.m + 1).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

/** Monday (Sydney midnight) of the week containing ts, plus weekOffset weeks. */
export function weekStart(ts: number, weekOffset = 0): number {
  const p = sydneyParts(ts);
  const sinceMonday = (p.wd + 6) % 7;
  return sydneyTs(p.y, p.m, p.d - sinceMonday + weekOffset * 7, 0, 0);
}

export interface Hours {
  open: number;
  close: number;
}

/** Opening hours by weekday (0 = Sunday), in minutes after midnight. Monday is closed. */
export const HOURS: Record<number, Hours | null> = {
  0: { open: 12 * 60, close: 21 * 60 },
  1: null,
  2: { open: 17 * 60, close: 22 * 60 },
  3: { open: 17 * 60, close: 22 * 60 },
  4: { open: 17 * 60, close: 22 * 60 },
  5: { open: 12 * 60, close: 23 * 60 },
  6: { open: 12 * 60, close: 23 * 60 },
};

export function hoursOn(ts: number): Hours | null {
  return HOURS[sydneyParts(ts).wd] ?? null;
}

export function isOpen(now: number): boolean {
  const h = hoursOn(now);
  if (!h) return false;
  const m = minutesIntoDay(now);
  return m >= h.open && m < h.close;
}

/** A readable status line for the hero, e.g. "Open until 11:00 pm" or "Opens Tuesday 5:00 pm". */
export function serviceStatus(now: number): { open: boolean; text: string } {
  if (isOpen(now)) {
    const h = hoursOn(now) as Hours;
    return { open: true, text: `Open now until ${clockLabel(h.close)}` };
  }
  const h = hoursOn(now);
  if (h && minutesIntoDay(now) < h.open) return { open: false, text: `Opens today at ${clockLabel(h.open)}` };
  for (let i = 1; i <= 7; i += 1) {
    const at = dayStart(now, i);
    const next = hoursOn(at + 12 * 60 * MIN);
    if (next) return { open: false, text: `Closed. Opens ${dayName(sydneyParts(at + 12 * 60 * MIN).wd)} at ${clockLabel(next.open)}` };
  }
  return { open: false, text: "Closed" };
}

export const MINUTE_MS = MIN;
