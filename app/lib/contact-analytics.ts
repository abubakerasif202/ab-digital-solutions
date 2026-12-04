"use client";

/** Signals the first interaction with an enquiry form. Carries no field values. */
export function trackEnquiryStart() {
  window.dispatchEvent(new Event("ab:enquiry-start"));
}

export function trackEnquirySuccess() {
  window.dispatchEvent(new Event("ab:enquiry-success"));
}
