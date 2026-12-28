import { demoSlugs } from "../demo/catalog";
import { projects } from "../project-data";
import { servicePages } from "../services/service-data";
import { allLandingPages, landingPath } from "../services/landing-data";
import { sanitizeLabel } from "./analytics-labels";

/**
 * Server-side closed vocabularies for stored analytics. Anyone can post to /api/analytics, so
 * paths, portfolio slugs, outbound destinations and referrers are stored only when they name
 * something this site already publishes (its routes and its project registry) or a known
 * traffic source. Anything else is collapsed to a fixed placeholder, so a visitor-chosen
 * string — a name, an email address, a phone number — never reaches the table.
 */

export const OTHER_PATH = "/(other)";
const OTHER = "other";

const STATIC_ROUTES = ["/", "/about", "/contact", "/experience", "/guides", "/privacy", "/services", "/studio", "/terms", "/work"];

const DEMO_SLUGS: ReadonlySet<string> = new Set(demoSlugs);

const KNOWN_ROUTES: ReadonlySet<string> = new Set([
  ...STATIC_ROUTES,
  ...demoSlugs.map((slug) => `/demo/${slug}`),
  ...projects.map((project) => `/work/${project.slug}`),
  ...servicePages.map((service) => `/services/${service.slug}`),
  ...allLandingPages.map((page) => landingPath(page)),
]);

const PROJECT_SLUGS: ReadonlySet<string> = new Set(projects.map((project) => project.slug));

const bareHost = (host: string) => host.toLowerCase().replace(/\.$/, "").replace(/^www\./, "");

/** Client sites, keyed by their live host, so a click or referral is stored as the project slug. */
const CLIENT_HOSTS: ReadonlyMap<string, string> = new Map(
  projects.map((project) => [bareHost(new URL(project.url).hostname), project.slug]),
);

/** Traffic sources and destinations worth naming. A host matches a domain or its subdomains. */
const KNOWN_DESTINATIONS: readonly (readonly [string, readonly string[]])[] = [
  ["google", ["google.com", "google.com.au", "g.page", "goo.gl", "share.google"]],
  ["bing", ["bing.com"]],
  ["duckduckgo", ["duckduckgo.com"]],
  ["yahoo", ["yahoo.com"]],
  ["chatgpt", ["chatgpt.com", "openai.com"]],
  ["perplexity", ["perplexity.ai"]],
  ["facebook", ["facebook.com", "fb.com", "fb.me"]],
  ["instagram", ["instagram.com"]],
  ["linkedin", ["linkedin.com", "lnkd.in"]],
  ["x", ["x.com", "twitter.com", "t.co"]],
  ["youtube", ["youtube.com", "youtu.be"]],
  ["whatsapp", ["whatsapp.com", "wa.me"]],
  ["github", ["github.com"]],
  ["vercel", ["vercel.com"]],
];

function destinationCategory(rawHost: string) {
  const host = bareHost(rawHost);
  const client = CLIENT_HOSTS.get(host);
  if (client) return `client:${client}`;
  for (const [category, domains] of KNOWN_DESTINATIONS) {
    if (domains.some((domain) => host === domain || host.endsWith(`.${domain}`))) return category;
  }
  return OTHER;
}

/** Stores a recognised route without query, fragment or trailing slash; anything else as OTHER_PATH. */
export function analyticsPath(rawPath: string) {
  const path = rawPath.split(/[?#]/, 1)[0];
  const trimmed = path.length > 1 ? path.replace(/\/+$/, "") : path;
  return KNOWN_ROUTES.has(trimmed) ? trimmed : OTHER_PATH;
}

/**
 * The label actually written for an event: the per-event screen from sanitizeLabel, then
 * portfolio slugs checked against the registry and hosts reduced to a destination category.
 */
export function storedLabel(eventName: string, label: string) {
  const value = sanitizeLabel(eventName, label);
  if (!value) return "";
  if (eventName === "cta_click") {
    if (value.startsWith("demo:")) return DEMO_SLUGS.has(value.split(":")[2]) ? value : "";
    if (value.startsWith("portfolio:")) return PROJECT_SLUGS.has(value.slice("portfolio:".length)) ? value : "";
    if (value.startsWith("outbound:")) return `outbound:${destinationCategory(value.slice("outbound:".length))}`;
    return value;
  }
  if (eventName === "portfolio_view") {
    if (value.startsWith("portfolio:")) return PROJECT_SLUGS.has(value.slice("portfolio:".length)) ? value : "";
    return value === "portfolio_section" || value === "portfolio_index" ? value : "";
  }
  if (eventName === "page_view") {
    return value
      .split("|")
      .map((part) => {
        if (!part.startsWith("ref:")) return part;
        const host = part.slice("ref:".length);
        return host === "private" || host === "redacted" ? part : `ref:${destinationCategory(host)}`;
      })
      .join("|");
  }
  return value;
}
