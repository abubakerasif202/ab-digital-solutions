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

/**
 * Optional budget bands. Values are append-only in spirit: never rename or remove a band that
 * earlier clients may still send. The first band starts at the advertised $500 website price.
 */
export const BUDGET_OPTIONS = [
  "$500–$2,000",
  "$2,000–$4,000",
  "$4,000–$8,000",
  "$8,000–$15,000",
  "$15,000+",
  "Not sure yet",
] as const;

/** Services whose scope typically starts above the lowest budget bracket. */
export const contactScopedServices: readonly string[] = [
  AUTOMATION_SERVICE,
  "E-commerce solutions",
];

export const contactScopeNote =
  "Note: Custom business software, inventory platforms and e-commerce builds typically scope from $4,000+ depending on integrations.";

/** Shown with the budget field on both forms. States only the approved starting price; inclusions are agreed per project. */
export const budgetHelp =
  "Basic small business websites start from $500 AUD. Typical custom projects cost more, and final pricing depends on scope.";
