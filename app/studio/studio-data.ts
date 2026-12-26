import { projectDestinationLabel, projectVisitLabel, projects, type Project } from "../project-data";
import { servicePages } from "../services/service-data";
import { contactServiceKeys, contactServices } from "../contact-options";

const mobileCaptures = new Set([
  "1st-class-express",
  "247-truck-tyre-services",
  "4-point-concrete",
  "adelaide-wholesale-tyres",
  "aftab-sons-transport",
  "cheap-adelaide-removalist",
  "decent-development",
  "fresh-stop",
  "gala-rentals",
  "maple-rentals",
  "milestone-development",
  "milestone-renovate",
]);

export const studioProjects = projects.map((project: Project) => ({
  slug: project.slug, name: project.name, sector: project.sector, description: project.description, image: project.image, alt: project.alt,
  destination: project.destination ?? "public",
  // Public websites, hosted showcases and staff-access systems keep the labels the case studies use.
  destinationLabel: projectDestinationLabel(project),
  visit: project.destination === "unavailable" || project.kind === "software" ? null
    : { href: project.url, label: projectVisitLabel(project) },
  gallery: project.gallery ?? [],
  mobile: project.gallery?.find(shot => shot.src.endsWith("-mobile.webp"))?.src ??
    (mobileCaptures.has(project.slug) ? `/studio/mobile/${project.slug}-mobile.webp` : null),
  tags: project.tags,
}));
export type StudioProject = (typeof studioProjects)[number];
export type ContactService = (typeof contactServices)[number];
export type StudioService = {
  title: string;
  description: string;
  href: string;
  cta: string;
  benefits: string[];
  /** Matches an option in the contact form so an enquiry can start with this service selected. */
  contactService: ContactService;
};

export const studioServices: StudioService[] = servicePages.map((service) => ({
  title: service.title,
  description: service.summary,
  href: `/services/${service.slug}`,
  cta: "Explore this service",
  benefits: [...service.benefits],
  // Each service page names the contact-form option that describes the same work.
  contactService: contactServiceKeys[service.contactKey],
}));
/** Services shown on the four 3D pedestals, by index into studioServices. */
export const featuredServiceIndexes = [0, 1, 2, studioServices.length - 1] as const;

/** Mirrors the homepage process so the Studio and the site describe delivery the same way. */
export const studioProcess = [
  ["Discover", "We agree on who the site is for and what they need to do, from requesting a quote to placing an order."],
  ["Design", "We map the pages and show you how a customer gets from the first screen to the next step."],
  ["Build", "We build the pages and forms, then review them with you on mobile and desktop."],
  ["Launch", "We check links, forms and layouts before the site goes live, then discuss ongoing support."],
] as const;

export function contactHref(service?: ContactService) {
  return service ? `/contact?service=${encodeURIComponent(service)}` : "/contact";
}
