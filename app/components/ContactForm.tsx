"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowIcon } from "../icons";
import { siteConfig } from "../site-config";
import { readAttribution } from "../lib/enquiry-attribution";
import { AUTOMATION_SERVICE, BUDGET_OPTIONS, budgetHelp, budgetNote, contactScopedServices, contactScopeNote, contactServiceKeys, contactServices, legacyServiceLabels, UNSURE_SERVICE } from "../contact-options";
import { trackEnquiryStart, trackEnquirySuccess } from "../lib/contact-analytics";
import type { DemoCatalogEntry } from "../demo/catalog";
import "../styles/enquiry-details.css";

type FormState = "idle" | "sending" | "success" | "error";

interface ContactFormProps {
  /** Heading level for the form title, so it nests under its section heading. */
  titleAs?: "h2" | "h3";
  simplified?: boolean;
}

const SERVICES_ERROR_ID = "services-error";
const SERVICES_HELP_ID = "services-help";
const BUDGET_HELP_ID = "budget-help";
const SERVICES_ERROR = "Choose at least one service, or “Not sure yet”.";

// Both variants submit the same values; the homepage only shortens a few visible labels.
const homepageServices = [
  [contactServiceKeys["web-design"], "Website"],
  [contactServiceKeys.ecommerce, "Online store"],
  [AUTOMATION_SERVICE, AUTOMATION_SERVICE],
  [contactServiceKeys.seo, contactServiceKeys.seo],
  [contactServiceKeys.marketing, contactServiceKeys.marketing],
  [contactServiceKeys.branding, contactServiceKeys.branding],
  [contactServiceKeys.maintenance, contactServiceKeys.maintenance],
  [UNSURE_SERVICE, UNSURE_SERVICE],
] as const;

const detailedServices = [...contactServices, UNSURE_SERVICE].map((service) => [service, service] as const);

/** "Not sure yet" is exclusive: choosing it clears the other services, and choosing a service clears it. */
function keepUnsureExclusive(form: HTMLFormElement, changed: HTMLInputElement) {
  if (!changed.checked) return;
  form.querySelectorAll<HTMLInputElement>('input[name="service"]:checked').forEach((input) => {
    if (input !== changed && (changed.value === UNSURE_SERVICE || input.value === UNSURE_SERVICE)) input.checked = false;
  });
}

export function ContactForm({ titleAs: Title = "h3", simplified = false }: ContactFormProps) {
  const titleId = useId();
  const sendingRef = useRef(false);
  const startedRef = useRef(false);
  // One identifier per submission attempt, reused when the visitor retries after a
  // failure so the server can deduplicate; replaced only after a confirmed send.
  const submissionIdRef = useRef<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formStatus, setFormStatus] = useState("");
  const [formState, setFormState] = useState<FormState>("idle");

  const formRef = useRef<HTMLFormElement>(null);
  const [showScopeNote, setShowScopeNote] = useState(false);
  // The case study that sent the visitor here, shown as an ordinary field they can change or clear.
  const [projectReference, setProjectReference] = useState("");
  // A demo that sent the visitor here (/contact?demo=ember-olive): its name goes in the project
  // reference, and its features are offered as chips so the visitor can say what they want built.
  const [demoEntry, setDemoEntry] = useState<DemoCatalogEntry | null>(null);
  const [demoFeatureIds, setDemoFeatureIds] = useState<string[]>([]);

  // Only a published project slug is accepted, so the field can never be filled with link text.
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("project");
    if (!slug) return;
    let active = true;
    // Loaded on demand, so a clean visit never downloads the portfolio with the form.
    void import("../project-data").then(({ findProject }) => {
      const project = findProject(slug);
      if (active && project) setProjectReference(project.name);
    });
    return () => { active = false; };
  }, []);

  // Only a catalogued demo slug is accepted; ?feature= preselects known feature ids and ignores the rest.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("demo");
    if (!slug) return;
    const wanted = (params.get("feature") ?? "").split(",").filter(Boolean);
    let active = true;
    void import("../demo/catalog").then(({ findDemo }) => {
      const entry = findDemo(slug);
      if (!active || !entry) return;
      setDemoEntry(entry);
      setDemoFeatureIds(entry.features.filter((feature) => wanted.includes(feature.id)).map((feature) => feature.id));
      setProjectReference("Demo: " + entry.name + " (" + entry.product + ")");
    });
    return () => { active = false; };
  }, []);

  // Mirrors the checked service boxes into state so the budget helper note can react to them.
  const syncScopeNote = () => {
    const checked = Array.from(formRef.current?.querySelectorAll<HTMLInputElement>('input[name="service"]:checked') ?? []);
    setShowScopeNote(checked.some((input) => contactScopedServices.includes(input.value)));
  };

  // A link such as /contact?service=ecommerce (a short key) or ?service=E-commerce%20solutions (the
  // exact label) starts the form with that service selected. Anything unknown is ignored. The query is
  // read on mount from the browser location rather than through the Next.js search-params hook, so static prerendering needs no Suspense boundary.
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("service");
    const keyed = requested && Object.hasOwn(contactServiceKeys, requested)
      ? contactServiceKeys[requested as keyof typeof contactServiceKeys]
      : undefined;
    const legacy = requested && Object.hasOwn(legacyServiceLabels, requested) ? legacyServiceLabels[requested] : undefined;
    const match = keyed ?? legacy ?? contactServices.find((service) => service === requested);
    if (!match) return;
    formRef.current?.querySelectorAll<HTMLInputElement>('input[name="service"]').forEach((input) => {
      input.checked = input.value === match;
      const label = input.closest("label");
      if (input.checked && label?.hidden) label.hidden = false;
    });
    syncScopeNote();
    // Draw the eye to the preselected choice; motion is skipped for visitors who prefer reduced motion.
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    formRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    const chips = formRef.current?.querySelector(".form-services");
    chips?.classList.add("is-preselected");
    const timer = window.setTimeout(() => chips?.classList.remove("is-preselected"), 2400);
    return () => window.clearTimeout(timer);
  }, []);

  // ?budget= (sent by the homepage scope estimator) preselects a budget only when it is an offered
  // option, spelled exactly; anything else is ignored and the field stays optional and unselected.
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("budget");
    if (!requested || !(BUDGET_OPTIONS as readonly string[]).includes(requested)) return;
    formRef.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[name="budget"]').forEach((field) => {
      const disclosure = field.closest("details");
      if (disclosure) disclosure.open = true;
      if (field instanceof HTMLSelectElement) field.value = requested;
      else field.checked = field.value === requested;
    });
  }, []);

  const serviceError = SERVICES_ERROR;
  const serviceChoices = simplified ? homepageServices : detailedServices;

  const clearError = (key: string) => setFieldErrors((current) => (current[key] ? { ...current, [key]: "" } : current));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (sendingRef.current) return;
    const formData = new FormData(form);
    const services = formData.getAll("service").map(String);
    if (services.length === 0) {
      setFieldErrors((current) => ({ ...current, services: serviceError }));
    }
    if (!form.reportValidity()) return;
    if (services.length === 0) {
      form.querySelector<HTMLInputElement>('input[name="service"]')?.focus();
      return;
    }

    sendingRef.current = true;
    setFormState("sending");
    setFormStatus("Sending your enquiry…");
    // Both form variants submit the same services array.
    const fields = Object.fromEntries([...formData.entries()].filter(([key]) => key !== "service" && key !== "feature"));
    // Demo context travels in the message, so the enquiry API and its notification need no new fields.
    const wantedFeatures = formData.getAll("feature").map(String);
    const demoNote = demoEntry
      ? "\n\nDemo explored: " + demoEntry.name + " (" + demoEntry.industry + ")\nFeatures wanted: " + (wantedFeatures.length ? wantedFeatures.join(", ") : "not specified")
      : "";
    submissionIdRef.current ??= crypto.randomUUID();
    let attribution = {};
    try {
      attribution = readAttribution(window.sessionStorage, navigator as Navigator & { globalPrivacyControl?: boolean });
    } catch {
      // Blocked storage must never block an enquiry.
    }
    const payload = { ...fields, message: String(fields.message ?? "") + demoNote, services, submissionId: submissionIdRef.current, attribution };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok || !result || typeof result !== "object" || !("ok" in result) || result.ok !== true) {
        const error = result && typeof result === "object" && "error" in result && typeof result.error === "string"
          ? result.error : `We could not confirm delivery. Please email ${siteConfig.email} before resending.`;
        throw new Error(error);
      }
      form.reset();
      syncScopeNote();
      submissionIdRef.current = null;
      setProjectReference("");
      // A delivered enquiry ends this lifecycle: typing a new one counts as a new form start.
      startedRef.current = false;
      setFieldErrors({});
      if (!fields.company) trackEnquirySuccess();
      setFormState("success");
      setFormStatus("Thank you. We’ll read your enquiry and be in touch with a next step.");
    } catch (error) {
      setFormState("error");
      setFormStatus(controller.signal.aborted
        ? `We could not confirm delivery. Please email ${siteConfig.email} before resending.`
        : error instanceof Error ? error.message : `Please email ${siteConfig.email}.`);
    } finally {
      clearTimeout(timeout);
      sendingRef.current = false;
    }
  };

  const describedBy = (id: string, help?: string) =>
    [help, fieldErrors[id] ? `${id}-error` : undefined].filter(Boolean).join(" ") || undefined;

  return (
    <form ref={formRef} className={`contact-form enquiry-form${simplified ? " enquiry-form--simple" : ""}`} data-state={formState} method="post" action="/api/contact" onSubmit={handleSubmit}
      aria-labelledby={titleId}
      onInvalidCapture={(event) => {
        const field = event.target;
        if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
          setFieldErrors((current) => ({ ...current, [field.id]: field.validationMessage }));
        }
        if (field instanceof HTMLElement) {
          const disclosure = field.closest("details");
          if (disclosure && !disclosure.open) {
            disclosure.open = true;
            if (field === event.currentTarget.querySelector(":invalid")) field.focus();
          }
        }
      }}
      onInput={(event) => {
        const field = event.target;
        // One form_start per enquiry lifecycle, so retyping never inflates the count. The
        // hidden honeypot field is ignored: bots fill it, people do not.
        const isHoneypot = field instanceof HTMLInputElement && field.name === "company";
        if (!startedRef.current && !isHoneypot) {
          startedRef.current = true;
          trackEnquiryStart();
        }
        if (field instanceof HTMLInputElement && field.name === "service") {
          if (formRef.current) keepUnsureExclusive(formRef.current, field);
          syncScopeNote();
          // Deselecting the last service raises the error straight away so it is announced in context.
          const anyChecked = formRef.current?.querySelector('input[name="service"]:checked');
          if (anyChecked) clearError("services");
          else setFieldErrors((current) => ({ ...current, services: serviceError }));
        }
        else if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) clearError(field.id);
      }} aria-busy={formState === "sending"}>
      <noscript>
        <style>{`.contact-form .enquiry-details, .contact-form .form-grid, .contact-form .form-chips, .contact-form .form-field, .contact-form .form-actions, .contact-form .form-note, .contact-form .form-status, .contact-form .enquiry-form-required { display: none !important; }`}</style>
        <p>
          To discuss your project, email <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a> or call{" "}
          <a href={`tel:${siteConfig.phoneInternational}`}>{siteConfig.phoneDisplay}</a>.
        </p>
      </noscript>
      {/* Honeypot: hidden from people and assistive tech. Never reuse its name for a real field. */}
      <div className="form-trap" aria-hidden="true" style={{ display: "none" }}>
        <label htmlFor="company">Company website</label>
        <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="enquiry-form-head">
        <div><p className="eyebrow folio-chapter">The brief</p><Title id={titleId} className="enquiry-form-title">Project enquiry</Title></div>
        <p className="enquiry-form-required"><span aria-hidden="true">*</span> Required</p>
      </div>

      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="full-name">Name <span className="form-req" aria-hidden="true">*</span></label>
          <input id="full-name" name="fullName" type="text" autoComplete="name" maxLength={160} required aria-required="true"
            placeholder="Your name" aria-invalid={Boolean(fieldErrors["full-name"])} aria-describedby={describedBy("full-name")} />
          {fieldErrors["full-name"] && <span className="field-error" id="full-name-error">{fieldErrors["full-name"]}</span>}
        </div>
        <div className="form-field">
          <label htmlFor="email">Email <span className="form-req" aria-hidden="true">*</span></label>
          <input id="email" name="email" type="email" autoComplete="email" maxLength={254} required aria-required="true"
            placeholder="you@business.com.au" aria-invalid={Boolean(fieldErrors.email)} aria-describedby={describedBy("email")} />
          {fieldErrors.email && <span className="field-error" id="email-error">{fieldErrors.email}</span>}
        </div>
      </div>

      {projectReference && (
        <div className="form-field">
          <label htmlFor="project-reference">Project you’re referencing <span className="form-optional">(optional)</span></label>
          <input id="project-reference" name="projectReference" type="text" maxLength={160} defaultValue={projectReference} />
        </div>
      )}

      {demoEntry && (
        <fieldset className="form-chips form-demo-features" data-testid="demo-features">
          <legend>Features you would like <span className="form-optional">(optional)</span></legend>
          <p className="form-help">You explored {demoEntry.name}. Tick what you would like built for your business.</p>
          <div className="form-chip-row">
            {demoEntry.features.map((feature) => (
              <label className="form-chip" key={feature.id}>
                <input type="checkbox" name="feature" value={feature.label} defaultChecked={demoFeatureIds.includes(feature.id)} />
                <span>{feature.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="form-chips form-services" aria-describedby={fieldErrors.services ? `${SERVICES_HELP_ID} ${SERVICES_ERROR_ID}` : SERVICES_HELP_ID}>
        <legend>What do you need? <span className="form-req" aria-hidden="true">*</span><span className="sr-only"> (required)</span></legend>
        <p className="form-help" id={SERVICES_HELP_ID}>Choose at least one service. You can select several; “Not sure yet” clears the others.</p>
        <div className="form-chip-row">
          {serviceChoices.map(([service, label]) => (
            <label className="form-chip" key={service}>
              <input type="checkbox" name="service" value={service} />
              <span>{label}</span>
            </label>
          ))}
        </div>
        {fieldErrors.services && <span className="field-error" id={SERVICES_ERROR_ID} role="alert">{fieldErrors.services}</span>}
      </fieldset>

      <details className="enquiry-details">
        <summary>Add more detail (optional)</summary>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="phone">Phone <span className="form-optional">(optional)</span></label>
            <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={50} placeholder="04xx xxx xxx" />
          </div>
          <div className="form-field">
            <label htmlFor="business">Business <span className="form-optional">(optional)</span></label>
            <input id="business" name="business" type="text" autoComplete="organization" maxLength={160} placeholder="Business or website" />
          </div>
        </div>
        {simplified ? (
          <div className="form-field">
            <label htmlFor="project-budget">Budget <span className="form-optional">(optional)</span></label>
            <select id="project-budget" name="budget" defaultValue="" aria-describedby={BUDGET_HELP_ID}>
              <option value="">No budget selected</option>
              {BUDGET_OPTIONS.map((budget) => <option key={budget} value={budget}>{budget}</option>)}
            </select>
          </div>
        ) : (
          <fieldset className="form-chips form-budget" aria-describedby={BUDGET_HELP_ID}>
            <legend>Budget <span className="form-optional">(optional)</span></legend>
            <div className="form-chip-row">
              {BUDGET_OPTIONS.map((budget) => (
                <label className="form-chip form-chip--mono" key={budget}>
                  <input type="radio" name="budget" value={budget} />
                  <span>{budget}</span>
                </label>
              ))}
            </div>
            {showScopeNote && <p className="form-help form-scope-note" role="note">{contactScopeNote}</p>}
          </fieldset>
        )}
      </details>
      <p className="form-help" id={BUDGET_HELP_ID}>{budgetHelp} {budgetNote}</p>

      <div className="form-field">
        <label htmlFor="message">Project details <span className="form-req" aria-hidden="true">*</span></label>
        <textarea id="message" name="message" rows={5} maxLength={demoEntry ? 3500 : 4000} required aria-required="true"
          placeholder={demoEntry ? "Tell us about your business and how you would like this to work for you." : "What you are building, who it is for and what success looks like."}
          aria-invalid={Boolean(fieldErrors.message)} aria-describedby={describedBy("message", "message-help")} />
        <p className="form-help" id="message-help">A few sentences is plenty.</p>
        {fieldErrors.message && <span className="field-error" id="message-error">{fieldErrors.message}</span>}
      </div>

      <div className="form-actions">
        <button className="button button-primary" type="submit" disabled={formState === "sending"}>
          {formState === "sending" ? <>Sending… <span className="form-spinner" aria-hidden="true" /></> : <>Send project enquiry <ArrowIcon direction="right" /></>}
        </button>
        <a className="form-call" href={`tel:${siteConfig.phoneInternational}`}>Or call {siteConfig.phoneDisplay}</a>
        <p className="form-next">We’ll review your brief and suggest a next step. You’ll receive the scope and price in writing before work begins.</p>
      </div>
      <p className="form-note">We use your details to respond to this enquiry. <Link href="/privacy" prefetch={false}>Privacy policy</Link></p>
      <p className={`form-status ${formState}`} role="status" aria-live="polite">
        {(formState === "success" || formState === "error") && (
          <strong className="form-status-label">
            <span aria-hidden="true">{formState === "success" ? "✓" : "!"}</span>{" "}
            {formState === "success" ? "Enquiry received" : "Please check your enquiry"}
          </strong>
        )}
        {formStatus}
        {formState === "success" && (
          <svg className="enquiry-plane" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <path d="M1 10 23 2 16 23 11 15 20 5 9 13Z" />
          </svg>
        )}
      </p>
    </form>
  );
}
