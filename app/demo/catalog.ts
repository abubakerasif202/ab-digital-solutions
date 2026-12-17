/**
 * The three flagship demo products. Pure data (no React) so the landing page, the contact form, the
 * sitemap and the analytics vocabulary can all read it without pulling in a demo application.
 *
 * Every business here is fictional. The demos run entirely in the visitor's browser: nothing is sent
 * to a server, no payment is taken and no real customer information exists in them.
 */

export type DemoSlug = "ember-olive" | "aurel" | "vanta";

export interface DemoCatalogEntry {
  slug: DemoSlug;
  name: string;
  /** Fictional brand line shown under the name. */
  brand: string;
  /** What the product is, in a few words. */
  product: string;
  industry: string;
  /** Short key accepted by the enquiry form's `service` parameter. */
  serviceKey: "custom-software" | "ecommerce";
  tagline: string;
  problem: string;
  solution: string;
  stack: readonly string[];
  /** Headline capabilities shown on the landing card. */
  highlights: readonly string[];
  /** The signature interaction, described as a visitor would try it. */
  signature: string;
  /** Selectable on the enquiry form; ids are the stable form values. */
  features: readonly { id: string; label: string }[];
  /** Colour roles for the landing card tint. Each demo keeps its own identity inside the app. */
  palette: { ground: string; surface: string; ink: string; accent: string };
  customerLabel: string;
  adminLabel: string;
}

const common = [
  { id: "integrations", label: "Payments, accounting or email integrations" },
  { id: "custom-workflow", label: "A workflow specific to my business" },
] as const;

export const demoCatalog: readonly DemoCatalogEntry[] = [
  {
    slug: "ember-olive",
    name: "Ember & Olive",
    brand: "Modern Australian dining",
    product: "Restaurant management & online ordering",
    industry: "Restaurants & hospitality",
    serviceKey: "custom-software",
    tagline: "Order, cook, seat and settle the night from one system.",
    problem: "Orders arrive by phone, delivery apps and walk-ins, so the kitchen, the floor and the till each hold a different version of the night.",
    solution: "One ordering site feeding a live kitchen display, table plan, menu editor, stock count and roster, so a status change in the kitchen reaches the customer's tracking screen at once.",
    stack: ["Next.js", "React", "TypeScript", "Simulated in-browser backend"],
    highlights: ["Customisable menu and cart", "Pickup, delivery and reservations", "Kitchen display system", "Inventory, roster and analytics"],
    signature: "Place an order, then open the admin panel and the kitchen display. Move the order along and watch your tracking screen follow.",
    features: [
      { id: "online-ordering", label: "Online ordering" },
      { id: "reservations", label: "Table reservations" },
      { id: "kitchen-display", label: "Kitchen display system" },
      { id: "menu-inventory", label: "Menu and inventory management" },
      { id: "staff-rosters", label: "Staff rosters" },
      { id: "sales-analytics", label: "Sales analytics" },
      ...common,
    ],
    palette: { ground: "#F4ECDD", surface: "#FFF9EE", ink: "#23211C", accent: "#6B7A3A" },
    customerLabel: "Order online",
    adminLabel: "Restaurant admin",
  },
  {
    slug: "aurel",
    name: "AUREL Property Group",
    brand: "Architectural residential sales",
    product: "Luxury real estate platform & CRM",
    industry: "Real estate",
    serviceKey: "custom-software",
    tagline: "From the first enquiry to the signed contract.",
    problem: "Listings, inspection bookings and buyer enquiries live in separate tools, so good leads go cold and agents never see the whole pipeline.",
    solution: "A cinematic listings site wired into an agent CRM: search, shortlist and book an inspection, and the appointment lands in the agent's calendar and pipeline.",
    stack: ["Next.js", "React", "TypeScript", "Simulated in-browser backend"],
    highlights: ["Search, filters and galleries", "Favourites and repayment estimator", "Drag-and-drop sales pipeline", "Inspection calendar and commission estimates"],
    signature: "Book an inspection on a listing, then open the agent's CRM and calendar to find your appointment waiting.",
    features: [
      { id: "listings-search", label: "Property listings with search and filters" },
      { id: "inspection-booking", label: "Inspection booking" },
      { id: "lead-pipeline", label: "Lead management and sales pipeline" },
      { id: "repayment-estimator", label: "Mortgage repayment estimator" },
      { id: "agent-reporting", label: "Agent performance and commission reporting" },
      { id: "enquiry-inbox", label: "Enquiry inbox" },
      ...common,
    ],
    palette: { ground: "#E8E3D8", surface: "#F5F1E8", ink: "#16161A", accent: "#A98C58" },
    customerLabel: "Browse properties",
    adminLabel: "Agent CRM",
  },
  {
    slug: "vanta",
    name: "VANTA Objects",
    brand: "Considered technology and lifestyle",
    product: "Premium e-commerce & business intelligence",
    industry: "Retail & e-commerce",
    serviceKey: "ecommerce",
    tagline: "A storefront and the numbers behind it, moving together.",
    problem: "The storefront, stock sheet and sales report are updated by hand, so the numbers are always a day behind the shelf.",
    solution: "A storefront whose every sale updates inventory, revenue, order history and the analytics dashboard in the same moment.",
    stack: ["Next.js", "React", "TypeScript", "Simulated in-browser backend"],
    highlights: ["Filters, variants and wishlist", "Promo codes and simulated checkout", "Live revenue charts and insights", "Inventory, refunds and low-stock alerts"],
    signature: "Buy a product, then open the dashboard to see stock fall, revenue rise and your order join the history.",
    features: [
      { id: "storefront", label: "Storefront with variants and filtering" },
      { id: "checkout-promos", label: "Checkout and promotional codes" },
      { id: "order-tracking", label: "Order tracking and fulfilment" },
      { id: "inventory-alerts", label: "Inventory and low-stock alerts" },
      { id: "revenue-analytics", label: "Revenue analytics and insights" },
      { id: "refunds-discounts", label: "Refunds and discount management" },
      ...common,
    ],
    palette: { ground: "#0B0B0C", surface: "#161618", ink: "#F2F2F0", accent: "#C9CCD1" },
    customerLabel: "Shop the collection",
    adminLabel: "Business dashboard",
  },
];

export const demoSlugs: readonly DemoSlug[] = demoCatalog.map((entry) => entry.slug);

export function findDemo(slug: string | null | undefined): DemoCatalogEntry | undefined {
  return demoCatalog.find((entry) => entry.slug === slug);
}

export const demoPath = (slug: DemoSlug, view: "customer" | "admin" = "customer") =>
  view === "admin" ? `/demo/${slug}?view=admin` : `/demo/${slug}`;

/** The enquiry link for a demo; the form reads `demo` and `feature` on load. */
export const demoEnquiryPath = (slug: DemoSlug) => `/contact?demo=${slug}&service=${findDemo(slug)?.serviceKey ?? "custom-software"}`;
