/** The calendar year in Sydney, for the footer's copyright line. */
export function currentSydneyYear(now: Date = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", year: "numeric" }).format(now));
}
