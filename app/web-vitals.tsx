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
  event_name:
    | "page_view"
    | "cta_click"
    | "web_vital"
    | "project_enquiry"
    | "form_start"
    | "quote_form_error"
    | "portfolio_view"
    | "pricing_view";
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
    const label = isLanding ? attributionLabel(document.referrer, window.location.search, window.location.origin) : "";
    sendAnalytics({ event_name: "page_view", path: pathname, ...(label ? { label } : {}) });
  }, [pathname]);

  // Observe key sections (portfolio_view, pricing_view) once per route mount.
  useEffect(() => {
    if (!pathname || !("IntersectionObserver" in window)) return;
    const seen = new Set<string>();
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-track-view]"));
    if (targets.length === 0) return;

    const emit = (value: string) => {
      if (seen.has(value)) return;
      seen.add(value);
      if (value === "pricing_section" || value === "pricing_guide") {
        sendAnalytics({ event_name: "pricing_view", path: pathname, label: value });
      } else if (value === "portfolio_section" || value === "portfolio_index" || value.startsWith("portfolio:")) {
        sendAnalytics({ event_name: "portfolio_view", path: pathname, label: value });
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const value = (entry.target as HTMLElement).dataset.trackView;
          if (value) emit(value);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.05 },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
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
    function trackEnquiryError() {
      sendAnalytics({ event_name: "quote_form_error", path: window.location.pathname, label: "contact_form" });
    }
    function trackDemoEvent(event: Event) {
      const label = (event as CustomEvent<{ label?: unknown }>).detail?.label;
      if (typeof label === "string") sendAnalytics({ event_name: "cta_click", path: window.location.pathname, label: label.slice(0, 160) });
    }
    document.addEventListener("click", trackClick, { capture: true });
    window.addEventListener("ab:demo-event", trackDemoEvent);
    window.addEventListener("ab:enquiry-success", trackEnquiry);
    window.addEventListener("ab:enquiry-start", trackEnquiryStart);
    window.addEventListener("ab:enquiry-error", trackEnquiryError);
    return () => {
      document.removeEventListener("click", trackClick, { capture: true });
      window.removeEventListener("ab:demo-event", trackDemoEvent);
      window.removeEventListener("ab:enquiry-success", trackEnquiry);
      window.removeEventListener("ab:enquiry-start", trackEnquiryStart);
      window.removeEventListener("ab:enquiry-error", trackEnquiryError);
    };
  }, []);

  useReportWebVitals(reportWebVital);

  return null;
}
