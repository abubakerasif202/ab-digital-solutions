"use client";

/** Signals enquiry lifecycle events. Carries no field values or personal data. */
export function trackEnquiryStart() {
  window.dispatchEvent(new Event("ab:enquiry-start"));
}

export function trackEnquirySuccess() {
  window.dispatchEvent(new Event("ab:enquiry-success"));
}

export function trackEnquiryError() {
  window.dispatchEvent(new Event("ab:enquiry-error"));
}
