import { STARTER_PRICE } from "./pricing";

/** Enquiry label for the AI automation, custom software and business systems service (`/services/custom-software-business-systems`). */
export const AUTOMATION_SERVICE = "AI automation & business systems";

export const contactServices = [
  "Website design & development",
  "SEO & local visibility",
  "Branding & content",
  "E-commerce solutions",
  "Digital marketing",
  "Website care & support",
  AUTOMATION_SERVICE,
] as const;

/**
 * Labels that earlier versions of the form sent, mapped to the current option. Cached pages and
 * older clients keep working, and the enquiry email always shows the current label.
 */
export const legacyServiceLabels: Readonly<Record<string, (typeof contactServices)[number]>> = {
  "Custom software & business systems": AUTOMATION_SERVICE,
};

/** Short keys and canonical service slugs accepted by the preselected enquiry form. */
export const contactServiceKeys = {
  "web-design": "Website design & development",
  seo: "SEO & local visibility",
  branding: "Branding & content",
  ecommerce: "E-commerce solutions",
  marketing: "Digital marketing",
  maintenance: "Website care & support",
  "custom-software": AUTOMATION_SERVICE,
  "ai-automation": AUTOMATION_SERVICE,
  "web-design-sydney": "Website design & development",
  "seo-local-visibility": "SEO & local visibility",
  "branding-content": "Branding & content",
  "ecommerce-website-development": "E-commerce solutions",
  "digital-marketing": "Digital marketing",
  "website-maintenance": "Website care & support",
  "custom-software-business-systems": AUTOMATION_SERVICE,
} as const satisfies Record<string, (typeof contactServices)[number]>;

/** Exclusive choice: selecting it clears every other service, and the API rejects it alongside another service. */
export const UNSURE_SERVICE = "Not sure yet";

export type ContactServiceKey = keyof typeof contactServiceKeys;

/** Optional project budget ranges offered by both enquiry forms. They are not packages. */
export const BUDGET_OPTIONS = [
  "Under $1,000",
  "$1,000–$2,000",
  "$2,000–$4,000",
  "$4,000–$8,000",
  "$8,000–$15,000",
  "$15,000+",
  "Not sure — discuss my project",
] as const;

export type BudgetOption = (typeof BUDGET_OPTIONS)[number];

/**
 * Values earlier versions of the form sent. Open tabs and cached pages still post them, so the API keeps
 * accepting them and the enquiry email shows what the visitor chose. Never remove one.
 */
export const LEGACY_BUDGET_OPTIONS = ["$500–$2,000", "$8,000+", "Not sure yet"] as const;

/** Services whose scope typically starts above the lowest budget bracket. */
export const contactScopedServices: readonly string[] = [
  AUTOMATION_SERVICE,
  "E-commerce solutions",
];

export const contactScopeNote =
  "Note: E-commerce builds typically start from $3,500, and custom business software and inventory platforms from $4,000, depending on integrations.";

/** Shown with the budget field on both forms. States only the approved starting price; inclusions are agreed per project. */
export const budgetHelp =
  `Basic small business websites start from ${STARTER_PRICE}. Typical custom projects cost more, and final pricing depends on scope.`;

/** Form-only note, so the ranges are not read as package prices. */
export const budgetNote = "Ranges are project budgets, not fixed packages.";
