import { STARTER_PRICE } from "../pricing";
import type { ContactServiceKey } from "../contact-options";

export type ServiceProof = {
  /** Project slug from the canonical portfolio registry. */
  slug: string;
  /** What this project demonstrates for the service, shown on the project card. */
  role: string;
};

export type ServiceFaq = { question: string; answer: string };

type ServiceDefinition = {
  slug: string;
  /** Short name used in navigation, cards and breadcrumbs. */
  title: string;
  /** On-page H1; carries the commercial and local search intent. */
  h1: string;
  seoTitle: string;
  seoDescription: string;
  summary: string;
  intro: string;
  detailTitle: string;
  detail: string;
  benefits: readonly string[];
  /** Primary project; drives the hero visual and the service index preview. */
  featuredProject: string;
  /** Key passed as `?service=` so the enquiry form opens with this service selected. */
  contactKey: ContactServiceKey;
  ctaLabel: string;
  /** Primary case study first, then two supporting projects. */
  proof: readonly [ServiceProof, ServiceProof, ServiceProof];
  faqs: readonly [ServiceFaq, ServiceFaq, ServiceFaq, ServiceFaq];
};

export const servicePages = [
  {
    slug: "web-design-sydney",
    title: "Web Design Sydney",
    h1: "Web Design in Sydney",
    seoTitle: `Web Design Sydney | Websites from ${STARTER_PRICE} | AB Web Studio`,
    seoDescription: `Basic small business websites from ${STARTER_PRICE}; custom websites are quoted in writing. Fast, search-ready web design from a Sydney studio.`,
    summary: "Premium, responsive websites designed around your customers, your offer and the enquiries your business needs.",
    intro: `Web design in Sydney for businesses that need a clearer path from first visit to genuine enquiry. Work directly with a Sydney web designer and developer on custom websites and website redesigns, not templates. Basic small business websites start from ${STARTER_PRICE}. Typical custom projects cost more, and final pricing depends on scope.`,
    detailTitle: "A website shaped around the decision your customer needs to make.",
    detail: "We bring positioning, content hierarchy, responsive UX and dependable development into one delivery process. For a redesign, show us which existing pages earn enquiries and which links or booking steps must survive the move. For a new website, start with the services your customers ask for and the action each page should support. Custom dashboards, integrations and operational workflows can be scoped alongside the public website.",
    benefits: ["Custom UX and visual direction", "Responsive, accessibility-conscious development", "Conversion-focused content structure", "Launch and measurement foundations"],
    featuredProject: "on-call-trailers",
    contactKey: "web-design",
    ctaLabel: "Get a free quote",
    proof: [
      { slug: "on-call-trailers", role: "Sydney Trailer Hire & Direct Bookings" },
      { slug: "milestone-renovate", role: "Renovation / Planning Platform" },
      { slug: "maple-rentals", role: "Mobility / Car rentals" },
    ],
    faqs: [
      {
        question: "Can the website include custom calculators, booking flows or application features?",
        answer: "Yes. Because we engineer sites in React, Next.js and TypeScript rather than restrictive page-builder templates, we can build custom quote calculators, driver application portals, or role-protected dashboards directly into your website.",
      },
      {
        question: "How much does a custom website design in Sydney typically cost?",
        answer: `Basic small business websites start from ${STARTER_PRICE}, with the scope agreed before work begins. Typical custom projects cost more: focused custom service websites and landing platforms usually range from $2,000 to $4,000, while larger multi-page commercial websites with custom interactions, CMS architectures or booking flows generally scope between $4,000 and $8,000+. Final pricing depends on scope, and you receive a fixed-price written proposal before any work begins.`,
      },
      {
        question: "How long does it take to design and launch a new website?",
        answer: "Most standard business websites move from initial discovery to live launch in 2 to 4 weeks, depending on content readiness and custom functionality. We establish clear review milestones early so your launch date stays predictable.",
      },
      {
        question: "Will my new website be fast on mobile and ready for Google search?",
        answer: "Every site is engineered mobile-first with clean semantic markup, optimised imagery, fast Core Web Vitals performance, and foundational LocalBusiness JSON-LD schema baked in before launch.",
      },
    ],
  },
  {
    slug: "ecommerce-website-development",
    title: "E-commerce Website Development",
    h1: "Ecommerce Website Design in Sydney",
    seoTitle: "Ecommerce Website Design Sydney | AB Web Studio",
    seoDescription: "Ecommerce website design in Sydney for online stores and product catalogues. Plan mobile browsing, cart enquiries or online checkout with AB Web Studio.",
    summary: "Fast, trustworthy online stores that make products easy to explore and purchasing feel effortless.",
    intro: "Ecommerce website design and development in Sydney for retailers and suppliers that need products to be easy to browse, understand and buy on any screen.",
    detailTitle: "A storefront built around how customers browse and buy.",
    detail: "We structure product catalogues, collections, navigation and checkout journeys around the way customers shop. Before choosing a checkout, decide whether buyers should pay online or send an enquiry for a quote. Fresh Stop is an example of a browsable catalogue with a cart-based enquiry. For a paid checkout, tell us how you manage product variants, stock, pickup or delivery, and who needs to handle orders after purchase.",
    benefits: ["Product and collection strategy", "Mobile commerce UX", "Checkout integration", "Performance and search foundations"],
    featuredProject: "adelaide-wholesale-tyres",
    contactKey: "ecommerce",
    ctaLabel: "Get a free quote",
    proof: [
      { slug: "adelaide-wholesale-tyres", role: "B2B Wholesale Platform" },
      { slug: "fresh-stop", role: "Grocery & Fresh Produce Online Catalogue" },
      { slug: "247-inventory-system", role: "Custom Inventory, Purchasing & Sales Platform" },
    ],
    faqs: [
      {
        question: "Can an online store support B2B wholesale enquiries as well as direct checkout?",
        // Adelaide Wholesale Tyres and Fresh Stop use cart-based enquiries, not online payment, so the
        // answer says that plainly and offers checkout as an addition rather than as demonstrated work.
        answer: "Yes. Our builds for Adelaide Wholesale Tyres and Fresh Stop show cart-based quote requests and trade pricing enquiries for commercial accounts, and we can add instant online checkout through a payment gateway such as Stripe where retail buyers need it.",
      },
      {
        question: "What does custom e-commerce website development cost?",
        answer: "Product catalogue websites and quote-driven storefronts typically start from $3,500 to $6,000, while full e-commerce platforms with payment gateways, live inventory syncing, custom filtering and database backends generally scope from $6,000 to $12,000+.",
      },
      {
        question: "Can you connect our online store to an inventory or warehouse management system?",
        answer: "Yes. We build custom PostgreSQL and Supabase backends as well as API integrations that synchronise product stock levels, SKU data, purchasing and invoicing across your storefront and internal staff systems.",
      },
      {
        question: "How do you keep mobile checkout fast for customers on the go?",
        answer: "We eliminate heavy third-party plugin bloat, design thumb-friendly product filtering, and streamline cart and address steps so mobile buyers can filter stock and complete an order or quote request in seconds.",
      },
    ],
  },
  {
    slug: "seo-local-visibility",
    title: "SEO & Local Visibility",
    h1: "SEO Services in Sydney",
    seoTitle: "SEO Sydney | Local & Technical SEO | AB Web Studio",
    seoDescription: "Technical and local SEO for Sydney businesses, built into fast, search-ready websites. Get found on Google with AB Web Studio.",
    summary: "Search-ready foundations that help the right customers find and understand your business.",
    intro: "SEO services in Sydney: technical SEO and local SEO that help search engines and qualified customers understand where your business fits, built on fast, well-structured websites.",
    detailTitle: "Search visibility starts with a clearer technical and content foundation.",
    detail: "We review architecture, page intent, content structure, schema, performance and local search signals, then turn the findings into a practical improvement plan. The focus is durable clarity and discoverability—not ranking guarantees or volume for its own sake.",
    benefits: ["Technical SEO review", "On-page optimisation", "Local search structure", "Measurement and improvement plan"],
    featuredProject: "zq-removals",
    contactKey: "seo",
    ctaLabel: "Get a free quote",
    proof: [
      { slug: "zq-removals", role: "Local-Service Positioning & JSON-LD" },
      { slug: "wild-pest-solutions", role: "NSW Regional & Local Search Foundation" },
      { slug: "cheap-adelaide-removalist", role: "Local Search Architecture & Rate Transparency" },
    ],
    faqs: [
      {
        question: "Why don't you offer guaranteed #1 Google rankings?",
        answer: "No agency controls Google's algorithm, and \"guaranteed ranking\" packages usually rely on low-value keywords or risky link schemes. Instead, we focus on verifiable engineering: technical crawlability, Core Web Vitals speed, suburb and service-area architecture, and structured data that drive genuine customer enquiries.",
      },
      {
        question: "What is included in a Technical & Local SEO engagement?",
        answer: "We audit and upgrade your page hierarchy, title and meta intent, internal linking, LocalBusiness and Service JSON-LD schema, Core Web Vitals performance, Google Search Console indexing health, and local Sydney/Australian geographic relevance.",
      },
      {
        question: "How is SEO & Local Visibility work priced?",
        answer: "Foundational technical SEO audits and on-page implementation sprints typically range from $1,500 to $3,500 as a fixed-scope project, with optional ongoing monthly search growth and local landing-page expansion tailored to your market competition.",
      },
      {
        question: "Can you fix the SEO on an existing website without rebuilding it from scratch?",
        answer: "Yes. If your current codebase is structurally sound, we implement technical fixes, schema markup and content restructuring directly. If legacy template bloat is actively holding back your mobile speed and indexing, we will show you the evidence and compare the ROI of a clean rebuild.",
      },
    ],
  },
  {
    slug: "branding-content",
    title: "Branding & Website Content",
    h1: "Branding & Website Content Sydney",
    seoTitle: "Brand Identity & Website Copywriting Sydney | AB Web Studio",
    seoDescription: "Cohesive brand direction, visual identity systems and conversion-focused website copywriting in Sydney for ambitious Australian service and trade businesses.",
    summary: "A coherent visual direction and persuasive words that make your business easier to recognise and trust.",
    intro: "Brand direction and website content that make an Australian business easier to recognise, understand and choose.",
    detailTitle: "A visual and verbal system that feels true to the business behind it.",
    detail: "We clarify positioning, value propositions, message hierarchy and visual direction before applying them across website content and campaign touchpoints. The result is a coherent foundation your team can use consistently, rather than a collection of disconnected design assets.",
    benefits: ["Brand direction", "Website messaging", "Content hierarchy", "Campaign-ready creative"],
    featuredProject: "decent-development",
    contactKey: "branding",
    ctaLabel: "Get a free quote",
    proof: [
      { slug: "decent-development", role: "Property & Development Identity" },
      { slug: "jufaja-homes", role: "Architectural Brand Direction & UI System" },
      { slug: "wild-pest-solutions", role: "Brand Positioning & Service Copywriting" },
    ],
    faqs: [
      {
        question: "Can you refine our existing brand identity rather than starting over?",
        answer: "Yes. If your logo and name already carry local recognition, we preserve that equity while sharpening your colour contrast, typography hierarchy, and messaging so your business looks authoritative on modern digital screens.",
      },
      {
        question: "Do you write the website copywriting from scratch?",
        answer: "Yes. Most business owners don't have time to stare at a blank document. Through a structured discovery interview, we extract your commercial strengths and write clear, persuasive Australian English copy structured to guide visitors toward an enquiry.",
      },
      {
        question: "What deliverables do we receive in a Branding & Content scope?",
        answer: "Depending on your scope, deliverables include your visual direction system (colour palette, typography scale, UI component styling), brand messaging hierarchy, complete page-by-page website copywriting, and campaign-ready creative assets.",
      },
      {
        question: "How is Branding & Website Content priced?",
        answer: "Standalone website copywriting and messaging architecture typically scopes from $1,200 to $2,500, while comprehensive brand direction paired with custom website design is scoped transparently inside a unified project proposal.",
      },
    ],
  },
  {
    slug: "digital-marketing",
    title: "Digital Marketing",
    h1: "Digital Marketing & Landing Pages Sydney",
    seoTitle: "Digital Marketing & Landing Pages Sydney | AB Web Studio",
    seoDescription: "High-converting campaign landing pages, quote funnels, GA4 conversion tracking and digital marketing foundations built in Sydney for measurable lead generation.",
    summary: "Focused campaigns and landing pages designed to attract attention and generate qualified enquiries.",
    intro: "Focused landing pages and campaign foundations that connect audience attention to a clear, measurable next step.",
    detailTitle: "Campaign journeys that stay aligned from first impression to enquiry.",
    detail: "We connect campaign direction, creative, landing-page structure and measurement around one commercial goal. Scope can include custom landing pages, lead-generation pathways, tracking foundations and iterative content improvements, with recommendations tied to the evidence available.",
    benefits: ["Campaign strategy", "Landing page design", "Lead-generation journeys", "Tracking foundations"],
    featuredProject: "milestone-development",
    contactKey: "marketing",
    ctaLabel: "Get a free quote",
    proof: [
      { slug: "milestone-development", role: "Project-Led Conversion Showcase" },
      { slug: "hf-removals-adelaide", role: "Instant Quote Capture & Lead Funnel" },
      { slug: "gala-rentals", role: "Direct Weekly Rental Booking Funnel" },
    ],
    faqs: [
      {
        question: "Why focus on custom landing pages instead of sending ad traffic to our homepage?",
        answer: "Homepages are built for general exploration, whereas paid search and social clicks need an immediate match to the exact service the customer just searched for. Dedicated landing pages with focused proof and instant quote forms significantly lower your cost per enquiry.",
      },
      {
        question: "What tracking and attribution foundations do you set up?",
        answer: "We configure Google Analytics 4 (GA4), Google Tag Manager, conversion linkers, phone-click and form-submission event tracking, and clean UTM capture so you know exactly which campaigns generate real phone calls and quote requests.",
      },
      {
        question: "Can you upgrade an underperforming campaign landing page we already run?",
        answer: "Yes. We audit your current message alignment, above-the-fold clarity, mobile load speed, and form friction, then either refactor the existing page or deploy a high-speed custom landing experience.",
      },
      {
        question: "How are Digital Marketing and landing page projects priced?",
        answer: "Custom conversion landing pages and tracking setups typically scope between $1,500 and $3,500 depending on interactive calculators or CRM integrations, with ongoing campaign landing-page experimentation scoped cleanly against your goals.",
      },
    ],
  },
  {
    slug: "website-maintenance",
    title: "Website Maintenance & Support",
    h1: "Website Maintenance Services in Sydney",
    seoTitle: "Website Maintenance Sydney | Website Support | AB Web Studio",
    seoDescription: "Need help with an existing website? AB Web Studio provides Sydney website maintenance for content updates, technical fixes, hosting support and performance.",
    summary: "Practical ongoing care that keeps your website current, secure and performing after launch.",
    intro: "Get help with the website you already have. AB Web Studio provides website maintenance in Sydney, including content changes, software updates, hosting support and performance fixes. Ask about a one-off issue or ongoing website support.",
    detailTitle: "Practical care for the website your business already depends on.",
    detail: "Tell us which pages or features are affected and what changed recently. We can review the code and hosting setup, then agree what to fix first. For an online catalogue, that might be a product update or a broken cart enquiry. For a service website, it might be a damaged link, a slow page or a contact form that needs testing.",
    benefits: ["Page and catalogue updates", "Software updates and technical fixes", "Broken link checks and enquiry form testing", "Hosting and performance support"],
    featuredProject: "247-truck-tyre-services",
    contactKey: "maintenance",
    ctaLabel: "Request Website Maintenance",
    proof: [
      { slug: "247-truck-tyre-services", role: "Emergency enquiry journey" },
      { slug: "aftab-sons-transport", role: "Ongoing Performance & Fleet Updates" },
      { slug: "fresh-stop", role: "Catalogue & Database Care" },
    ],
    faqs: [
      {
        question: "Can you maintain and support a website built by another developer or agency?",
        answer: "Yes. We begin with a quick technical codebase and hosting audit to verify framework versions, repository access and deployment pipelines, then establish a dependable support arrangement or fix immediate bugs first.",
      },
      {
        question: "What happens when we need urgent content updates or technical fixes?",
        answer: "Include the public website URL, the affected page and what you expected to happen. If the problem is intermittent, say which device or browser you used. Do not send passwords or customer information in the enquiry. Scope and timing are agreed after we review the issue.",
      },
      {
        question: "What technical checks do you perform behind the scenes?",
        answer: "Checks depend on the site and the maintenance scope. We can review certificate expiry, software versions, broken links, page performance and the journey from enquiry form to delivery. For recovery work, tell us whether a recent backup exists so we can advise on the next step.",
      },
      {
        question: "Do we need a monthly retainer, or can we book support in focused blocks?",
        answer: "We offer both. Businesses with active catalogues, frequent promotions or critical operational systems typically choose an ongoing monthly care plan, while smaller brochure sites can book structured improvement sprints as needed.",
      },
    ],
  },
  {
    slug: "custom-software-business-systems",
    title: "AI Automation & Business Systems",
    h1: "AI Automation & Custom Business Software",
    seoTitle: "AI Automation & Custom Software Sydney | AB Web Studio",
    seoDescription: "AI automation, custom business software, inventory platforms and staff web apps built in Sydney with Next.js, TypeScript and PostgreSQL.",
    summary: "Workflow automation, role-protected web applications, inventory platforms and internal tools built around the way your team works.",
    intro: "Workflow automation, role-protected web applications, inventory platforms and internal tools built around the exact workflows your team runs every day, with a person reviewing the results that matter.",
    detailTitle: "Software shaped around the way your business actually operates.",
    detail: "Off-the-shelf software often forces your team into clumsy workarounds or expensive per-seat licences. We design and engineer custom web applications using Next.js, TypeScript, Supabase and PostgreSQL that bring stock control, purchasing, customer quoting, invoicing and staff operations into one fast, secure interface.",
    benefits: ["Workflow automation with human review", "Inventory, stock & purchasing systems", "Staff portals & role-based dashboards", "Quote engines, invoicing & API integrations"],
    featuredProject: "247-inventory-system",
    contactKey: "custom-software",
    ctaLabel: "Scope Your System",
    proof: [
      { slug: "247-inventory-system", role: "Custom Inventory, Purchasing & Sales Platform" },
      { slug: "fresh-stop", role: "Custom Prisma + PostgreSQL Catalogue & Cart Enquiry Engine" },
      { slug: "milestone-renovate", role: "Guided Planning Tools & Supabase Workflow" },
    ],
    faqs: [
      {
        question: "When does a business need custom software instead of off-the-shelf SaaS tools?",
        answer: "When your team is stitching together spreadsheets, WhatsApp messages and multiple disconnected subscriptions just to track stock, dispatch jobs or price quotes. Custom software centralises your exact workflow with zero per-user licence fees.",
      },
      {
        question: "How much does custom business software or an internal web app cost?",
        answer: "Focused internal tools, custom quote engines or role-protected staff portals typically start from $4,000 to $8,000, while comprehensive multi-role inventory, purchasing, dispatch and invoicing platforms generally scope between $8,000 and $18,000+ delivered in clear milestones.",
      },
      {
        question: "How is sensitive company and customer data secured?",
        answer: "We engineer systems on enterprise-grade PostgreSQL and Supabase infrastructure featuring strict Row-Level Security (RLS), role-based staff authentication, encrypted connections, and automated database backups.",
      },
      {
        question: "Can our custom software integrate with our public website or existing tools?",
        answer: "Yes. Your public website and internal software can share a unified database—allowing customers to browse live stock or submit quote requests online while staff manage inventory, approvals and invoicing from a private dashboard.",
      },
    ],
  },
] as const satisfies readonly ServiceDefinition[];

export type ServicePage = (typeof servicePages)[number];

/** The service that carries AI automation; its URL predates the automation wording and stays stable. */
export const AUTOMATION_SERVICE_SLUG = "custom-software-business-systems";

export type WorkflowStep = { stage: "Starts" | "Automated" | "Reviewed" | "Result"; title: string; copy: string };

/**
 * Illustrative automation workflow for the AI Automation & Business Systems service. It is built from
 * records the 247 Inventory System already manages (quotes, invoices, customers, stock) and the quote
 * requests our service websites collect. It is an example, not a description of a client's live system.
 */
export const automationWorkflow: { label: string; title: string; note: string; steps: readonly WorkflowStep[] } = {
  label: "Example workflow",
  title: "From quote request to approved quote, with a person in control.",
  note: "Illustrative example. It uses the kind of quote, customer and invoice records the 247 Inventory System manages; it does not describe a client’s live automation or results.",
  steps: [
    { stage: "Starts", title: "A quote request arrives", copy: "A customer submits the quote form on your website, the same kind of request our removals sites collect." },
    { stage: "Automated", title: "Details are checked and a draft is prepared", copy: "The system checks for missing details, matches the customer record and drafts a quote from your current price list." },
    { stage: "Reviewed", title: "A staff member approves it", copy: "The draft waits in a staff dashboard. Someone on your team checks it, edits it if needed and decides whether it is sent." },
    { stage: "Result", title: "Records stay in step", copy: "An approved quote can become an invoice in the same system, so customer, job and payment records stay together." },
  ],
};

export function findService(slug: string): ServicePage | undefined {
  return servicePages.find((service) => service.slug === slug);
}

/** `/contact` link that opens the enquiry form with this canonical service slug preselected. */
export function serviceContactHref(service: Pick<ServicePage, "slug">): string {
  return `/contact?service=${encodeURIComponent(service.slug)}`;
}

export type ServiceDiscipline = {
  name: string;
  description: string;
  services: readonly ServicePage["slug"][];
};

/** Homepage pillars. Slugs are type-checked, and a test asserts every service appears exactly once. */
export const serviceDisciplines: readonly ServiceDiscipline[] = [
  { name: "Websites", description: "Responsive sites, brand identity and content that help customers find and enquire.", services: ["web-design-sydney", "branding-content"] },
  { name: "Online stores", description: "Product catalogues and checkout built around how customers buy.", services: ["ecommerce-website-development"] },
  { name: "Business systems", description: "AI automation and custom software for day-to-day operations.", services: ["custom-software-business-systems"] },
  { name: "Marketing & visibility", description: "Local SEO and digital marketing to help customers find your business.", services: ["seo-local-visibility", "digital-marketing"] },
  { name: "Ongoing support", description: "Updates, maintenance and improvements for your existing website.", services: ["website-maintenance"] },
];

/** Two-digit canonical index ("01"–"07") matching the `/services` index order. */
export function serviceIndexNumber(slug: ServicePage["slug"]): string {
  const index = servicePages.findIndex((service) => service.slug === slug);
  return String(index + 1).padStart(2, "0");
}

/** Homepage discipline pillar that groups a canonical service. */
export function serviceDisciplineFor(slug: ServicePage["slug"]): ServiceDiscipline | undefined {
  return serviceDisciplines.find((discipline) => discipline.services.includes(slug));
}

// Delivery details stay beside the canonical service definitions.
export const serviceDelivery: Record<ServicePage["slug"], {
  steps: readonly [string, string][];
  layers: readonly [string, string, string];
}> = {
  "web-design-sydney": {
    steps: [["Understand the audience", "Clarify the offer, existing content and the decisions visitors need to make."], ["Structure the experience", "Map pages, navigation and enquiry paths before refining the visual direction."], ["Develop responsively", "Build the interface across screen sizes with accessible interactions and search foundations."], ["Check and launch", "Review content, navigation and forms together before publishing."]],
    layers: ["Content & navigation", "Responsive interface", "Enquiry journey"],
  },
  "ecommerce-website-development": {
    steps: [["Map the catalogue", "Understand products, collections, stock information and the way customers buy."], ["Design product discovery", "Shape filtering, product information and mobile browsing around that catalogue."], ["Connect the purchase path", "Scope cart, checkout, payment and quote requirements around operational needs."], ["Review the full journey", "Check browsing, ordering and customer information before launch."]],
    layers: ["Product catalogue", "Cart & quote journey", "Order requirements"],
  },
  "seo-local-visibility": {
    steps: [["Inspect the foundations", "Review architecture, page intent, schema and technical search signals."], ["Prioritise the findings", "Create a practical plan based on the evidence and business priorities."], ["Improve the pages", "Refine content structure, on-page signals and local search clarity."], ["Review the evidence", "Use available measurement to choose the next useful improvement."]],
    layers: ["Page intent", "Technical structure", "Local relevance"],
  },
  "branding-content": {
    steps: [["Clarify the positioning", "Understand the audience, offer and existing brand materials."], ["Define the direction", "Align visual identity and message hierarchy with the business."], ["Create the content", "Apply the direction to website words and relevant creative touchpoints."], ["Check consistency", "Review the complete experience for a coherent visual and verbal system."]],
    layers: ["Business positioning", "Visual direction", "Website messaging"],
  },
  "digital-marketing": {
    steps: [["Define the campaign goal", "Agree the audience, offer and action the campaign should support."], ["Connect the journey", "Align creative and landing-page content with that action."], ["Build the destination", "Create the lead-generation path and scope measurement foundations."], ["Review and refine", "Use available evidence to improve the content and customer journey."]],
    layers: ["Audience & offer", "Landing experience", "Enquiry & measurement"],
  },
  "website-maintenance": {
    steps: [["Review the existing site", "Understand the current framework, content and operational dependencies."], ["Agree priorities", "Define support scope, response expectations and the most useful improvements."], ["Make focused changes", "Deliver updates, technical care and performance improvements with review points."], ["Validate the result", "Check affected journeys and agree the next maintenance priorities."]],
    layers: ["Existing website", "Focused improvements", "Technical checks"],
  },
  "custom-software-business-systems": {
    steps: [["Map the operational workflow", "Audit current spreadsheets, bottlenecks, staff roles and data handoffs before writing code."], ["Architect the data & permissions", "Design clean PostgreSQL schemas, role-based authentication and audit trails around your business rules."], ["Engineer the interface", "Build a fast, responsive web application optimised for desktop dispatchers and mobile field staff alike."], ["Deploy, train & iterate", "Launch with production backups, onboard your team smoothly and expand features as operations scale."]],
    layers: ["Operational workflow", "Role-based access & data", "Reporting & automation"],
  },
};
