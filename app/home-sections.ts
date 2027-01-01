/**
 * The homepage chapters, in page order. Eyebrow numbers are derived from this
 * list so they stay sequential whenever a chapter is added, moved or removed.
 */
export const homeSections = [
  { id: "work", label: "Featured work" },
  { id: "services", label: "Services" },
  { id: "about", label: "Meet the developer" },
  { id: "pricing", label: "Pricing" },
  { id: "process", label: "How it works" },
  { id: "testimonials", label: "Client reviews" },
  { id: "virtual-studio", label: "Demos & Virtual Studio" },
  { id: "faq", label: "FAQ" },
  { id: "contact", label: "Free quote" },
] as const;

export type HomeSectionId = (typeof homeSections)[number]["id"];

/** Two-digit chapter number for a homepage section, e.g. "03". */
export function sectionNumber(id: HomeSectionId): string {
  const index = homeSections.findIndex((section) => section.id === id);
  return String(index + 1).padStart(2, "0");
}

/** Eyebrow text for a homepage section, e.g. "03 / Pricing". */
export function sectionEyebrow(id: HomeSectionId): string {
  const section = homeSections.find((entry) => entry.id === id);
  return `${sectionNumber(id)} / ${section?.label ?? ""}`;
}
