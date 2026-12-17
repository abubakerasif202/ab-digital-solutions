"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { attributionLabel, linkLabel } from "./lib/analytics-labels";

declare global {
  interface Window {
    reportWebVitals?: (metric: unknown) => void;
  }
}

type AnalyticsPayload = {
  event_name: "page_view" | "cta_click" | "web_vital" | "project_enquiry" | "form_start";
  path: string;
  label?: string;
  metric_name?: string;
  metric_value?: number;
  metric_rating?: string;
  navigation_type?: string;
};

function sendAnalytics(payload: AnalyticsPayload) {
  if (typeof window === "undefined") return;
  if (navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;

  const body = JSON.stringify(payload);

  try {
    if (typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/analytics", blob)) return;
    }

    void fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics must never affect the visitor experience.
  }
}

/**
 * The path of the navigation a metric measured. With soft-navigation reporting a metric (for example CLS) can be
 * reported after the visitor has moved to another route, so the current location would credit the wrong page.
 * Only the same-origin pathname is used, as before: no query string or fragment leaves the browser.
 */
function measuredPath(metric: { navigationURL?: unknown }) {
  if (typeof metric.navigationURL === "string") {
    try {
      const url = new URL(metric.navigationURL, window.location.href);
      if (url.origin === window.location.origin) return url.pathname;
    } catch {
      // Fall back to the current route.
    }
  }
  return window.location.pathname;
}

// Module-level so its identity never changes: next/web-vitals registers every metric observer again (window
// listeners web-vitals never removes, and duplicate reports) whenever the reporter function changes.
function reportWebVital(metric: Parameters<Parameters<typeof useReportWebVitals>[0]>[0]) {
  if (typeof window !== "undefined" && typeof window.reportWebVitals === "function") {
    try {
      window.reportWebVitals(metric);
    } catch {
      // Silently ignore monitoring callback errors.
    }
  }

  sendAnalytics({
    event_name: "web_vital",
    path: measuredPath(metric as { navigationURL?: unknown }),
    metric_name: metric.name,
    metric_value: metric.value,
    metric_rating: metric.rating || "",
    navigation_type: metric.navigationType || "",
  });
}

export function WebVitals() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || lastPath.current === pathname) return;
    const isLanding = lastPath.current === null;
    lastPath.current = pathname;
    // Only the landing view carries attribution: client-side navigations keep the original
    // document.referrer and would otherwise repeat the same source on every page.
    const label = isLanding ? attributionLabel(document.referrer, window.location.search, window.location.origin) : "";
    sendAnalytics({ event_name: "page_view", path: pathname, ...(label ? { label } : {}) });
  }, [pathname]);

  useEffect(() => {
    function trackClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;

      const target = event.target.closest<HTMLElement>("[data-analytics],a[href]");
      if (!target) return;

      const explicitLabel = target.dataset.analytics?.trim();
      if (explicitLabel) {
        sendAnalytics({
          event_name: "cta_click",
          path: window.location.pathname,
          label: explicitLabel.slice(0, 160),
        });
        return;
      }

      if (!(target instanceof HTMLAnchorElement)) return;
      const label = linkLabel(target.getAttribute("href") || "", target.href, window.location.origin);

      if (label) {
        sendAnalytics({
          event_name: "cta_click",
          path: window.location.pathname,
          label,
        });
      }
    }

    function trackEnquiry() {
      sendAnalytics({ event_name: "project_enquiry", path: window.location.pathname, label: "contact_form" });
    }
    function trackEnquiryStart() {
      sendAnalytics({ event_name: "form_start", path: window.location.pathname, label: "contact_form" });
    }
    // Demo interactions raise this window event (app/demo/_shared/demo-events.ts); sending them here keeps
    // consent signals and the label vocabulary in one place. The label never carries visitor-entered text.
    function trackDemoEvent(event: Event) {
      const label = (event as CustomEvent<{ label?: unknown }>).detail?.label;
      if (typeof label === "string") sendAnalytics({ event_name: "cta_click", path: window.location.pathname, label: label.slice(0, 160) });
    }
    document.addEventListener("click", trackClick, { capture: true });
    window.addEventListener("ab:demo-event", trackDemoEvent);
    window.addEventListener("ab:enquiry-success", trackEnquiry);
    window.addEventListener("ab:enquiry-start", trackEnquiryStart);
    return () => {
      document.removeEventListener("click", trackClick, { capture: true });
      window.removeEventListener("ab:demo-event", trackDemoEvent);
      window.removeEventListener("ab:enquiry-success", trackEnquiry);
      window.removeEventListener("ab:enquiry-start", trackEnquiryStart);
    };
  }, []);

  useReportWebVitals(reportWebVital);

  return null;
}
