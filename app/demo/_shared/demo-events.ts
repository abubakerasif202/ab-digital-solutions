import type { DemoSlug } from "../catalog";

export type DemoEventKind = "launch" | "admin" | "feature" | "complete" | "enquiry";

/**
 * Reports a meaningful demo interaction to the site's first-party measurement.
 *
 * It only raises a window event; WebVitals (app/web-vitals.tsx) sends it through the same channel as
 * every other click, so Do Not Track and Global Privacy Control are respected and the label vocabulary
 * is checked server-side (see analytics-labels.ts). No visitor-entered text ever goes in a label.
 *
 * Labels are `demo:<kind>:<slug>` or, for a named feature, `demo:feature:<slug>:<feature-id>`.
 * `launch`, `admin` and `enquiry` fire once per page load for each demo.
 */
const sentOnce = new Set<string>();

export function trackDemo(kind: DemoEventKind, slug: DemoSlug, featureId?: string) {
  if (typeof window === "undefined") return;
  const id = featureId && /^[a-z0-9-]{1,40}$/.test(featureId) ? featureId : undefined;
  const label = `demo:${kind}:${slug}${id ? `:${id}` : ""}`;
  const once = kind === "launch" || kind === "admin" || kind === "enquiry" || kind === "feature" || kind === "complete";
  if (once) {
    if (sentOnce.has(label)) return;
    sentOnce.add(label);
  }
  window.dispatchEvent(new CustomEvent("ab:demo-event", { detail: { label } }));
}
