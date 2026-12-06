"use client";

import { useEffect } from "react";
import { captureAttribution } from "../lib/enquiry-attribution";

/** Records the landing page and campaign tags once per full page load. */
export function AttributionCapture() {
  useEffect(() => {
    try {
      captureAttribution(window.location, window.sessionStorage, navigator as Navigator & { globalPrivacyControl?: boolean });
    } catch {
      // Reading sessionStorage itself can throw when storage is blocked.
    }
  }, []);

  return null;
}
