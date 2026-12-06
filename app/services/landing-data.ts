import { STARTER_PRICE } from "../pricing";
import type { ServiceFaq, ServiceProof } from "./service-data";

/**
 * Keyword-targeted landing pages: audience and location variants of the web design service, plus
 * long-form guides. They are kept apart from `servicePages` because they are not separate services:
 * they do not appear in the service index pillars, the contact form's service list or the
 * organisation's offer catalogue. Every fact in this copy comes from the portfolio registry, the
 * service definitions or the owner's brief; gaps are marked with `TODO(owner):` instead of filled.
 */

export type LandingSection = {
  /** Fragment id for the section heading. */
  id: string;
  eyebrow: string;
  heading: string;
  paragraphs: readonly string[];
  points?: readonly string[];
};

export type LandingLink = { href: string; label: string };

type LandingKind = "audience" | "location" | "guide";

export type LandingDefinition = {
  slug: string;
  kind: LandingKind;
  /** Short name used in breadcrumbs, link lists and the footer. */
  title: string;
  h1: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  /** Lead paragraph; carries the primary keyword in its first sentence. */
  intro: string;
  sections: readonly LandingSection[];
  /** Portfolio proof, primary project first. Guides carry none. */
  proof: readonly ServiceProof[];
  proofHeading?: string;
  proofIntro?: string;
  faqs: readonly ServiceFaq[];
  /** Canonical service slug passed to the enquiry form (`/contact?service=`), or null for a general enquiry. */
  contactService: "web-design-sydney" | null;
  ctaLabel: string;
  related: readonly LandingLink[];
  /** Schema.org `serviceType`; guides publish an Article instead of a Service. */
  serviceType?: string;
  /** Places named in `areaServed`, most specific first. */
  areaServed?: readonly string[];
  /** ISO date the content last changed, used by the sitemap and the guide's Article schema. */
  lastModified: string;
};

const CONTENT_DATE = "2026-12-03";

export const landingPages = [
  {
    slug: "web-design-for-tradies",
    kind: "audience",
    title: "Web Design for Tradies",
    h1: "Websites for Tradies, Builders and Trade Businesses",
    seoTitle: "Web Design for Tradies & Builders | AB Web Studio",
    seoDescription: "Fast, mobile-first websites for tradies, builders, removalists and transport businesses, designed to turn local searches into quote requests.",
    eyebrow: "Trades, construction & transport",
    intro: "Web design for tradies has one job: turning someone who searched on their phone into a quote request or a phone call. AB Web Studio designs and builds fast, mobile-first websites for tradies, builders, removalists, transport operators and other trade businesses in Sydney and across Australia.",
    sections: [
      {
        id: "tradie-websites",
        eyebrow: "Who it is for",
        heading: "Web design for tradies who run on quotes and calls",
        paragraphs: [
          "A customer looking for a removalist, a builder or a tyre fitter rarely browses for long. They search, open two or three websites, and contact whichever business makes the next step obvious. Your website has to show what you do, where you work and how to get a price within the first screen, and it has to do that on a phone with a patchy signal.",
          "Our trade work covers removals, construction and property, interstate transport, truck tyre and roadside services, and trailer hire. Each of those businesses needed the same foundations: clear service pages, honest information about pricing and coverage, and a quote path that asks the right questions without wasting the customer's time.",
        ],
      },
      {
        id: "tradie-website-inclusions",
        eyebrow: "What is included",
        heading: "What a trade business website includes",
        paragraphs: [
          "Every project is scoped to how your jobs actually come in. A typical trade website brings together:",
        ],
        points: [
          "A page for each type of job you want more of, written in the words customers search with",
          "Service-area information, and suburb or route pages where they genuinely help customers",
          "Quote request forms that collect the details you need to price the job",
          "One-tap call buttons and contact details that stay within reach on mobile",
          "Project galleries and photography that show the standard of your work",
          "Technical SEO foundations: page titles, descriptions, structured data and fast loading",
        ],
      },
      {
        id: "construction-website-design",
        eyebrow: "Builders & construction",
        heading: "Builder and construction website design",
        paragraphs: [
          "Builders and construction companies sell on credibility, so the work itself has to lead. For DECENT Development, a Sydney construction business, we built a dark, refined site around a full-width architectural project gallery. For Jufaja Homes, the site separates home designs, house-and-land packages and display homes into dedicated enquiry pathways, so each type of buyer reaches the right conversation.",
          "Construction website design also means planning for larger, slower decisions. Clear capability pages, completed-project archives and straightforward contact paths help homeowners, developers and commercial clients understand whether you are the right fit before they call.",
        ],
      },
      {
        id: "custom-not-template",
        eyebrow: "Our approach",
        heading: "Custom design instead of a template",
        paragraphs: [
          "We build in Next.js and TypeScript rather than a page-builder template. That keeps pages fast, avoids plugin bloat and lets us add the tools trade businesses ask for, such as quote calculators, booking enquiries or published rate tables, without fighting the theme.",
          "Search readiness is built in from the start rather than added later: clean semantic markup, compressed images, structured data that describes your business and services, and a page structure that matches how people search for trades in your area.",
        ],
      },
      {
        id: "tradie-website-process",
        eyebrow: "How it runs",
        heading: "How a tradie website project runs",
        paragraphs: [
          "We start by understanding the jobs you want, the areas you cover and the questions customers ask before booking. From there we map the pages and quote journey, design and build the site responsively, then check content, navigation and forms together before launch. You receive a fixed-price written proposal before any work begins, and most standard business websites move from discovery to launch in two to four weeks, depending on content readiness and custom functionality.",
        ],
      },
    ],
    proofHeading: "Trade and transport websites we have built",
    proofIntro: "Real projects for a removalist, a Sydney builder and a heavy-vehicle transport company, each with its own case study.",
    proof: [
      { slug: "hf-removals-adelaide", role: "Instant quote form & suburb landing pages" },
      { slug: "decent-development", role: "Sydney construction project gallery" },
      { slug: "aftab-sons-transport", role: "Transport services & quote enquiries" },
    ],
    faqs: [
      {
        question: "Do tradies need a website if most work comes through word of mouth?",
        answer: "A referred customer will often look you up before they call. A clear website confirms you are the business they were told about, shows the work you do and the areas you cover, and gives them a fast way to request a quote, so a referral is less likely to drift to a competitor.",
      },
      {
        question: "Can my website show prices or reference rates?",
        answer: "Yes. HF Removals Adelaide and Cheap Adelaide Removalist both publish reference rates with clear conditions, because customers wanted pricing transparency before requesting a quote. We help you decide what is sensible to publish for your trade.",
      },
      {
        question: "Can customers send job details with their quote request?",
        answer: "Yes. Quote forms can ask for the details you need to price a job, such as property access, move size or the type of work. The Cheap Adelaide Removalist form, for example, gathers property access and inventory details before the first call.",
      },
      {
        question: "Can the website target the suburbs and regions I service?",
        answer: "Yes. We can add service-area information or dedicated suburb and route pages, as we did for HF Removals Adelaide. Each page needs genuinely useful local content rather than the same text with a suburb name swapped in.",
      },
      {
        question: "How much does a website for a tradie cost?",
        answer: `Basic small business websites start from ${STARTER_PRICE}. Custom tradie websites typically range from $2,000 to $4,000, while larger multi-page sites with custom interactions or booking flows generally scope between $4,000 and $8,000+. You receive a fixed-price written proposal before work begins. Our website cost guide explains what drives the price.`,
      },
    ],
    contactService: "web-design-sydney",
    ctaLabel: "Get a Quote",
    related: [
      { href: "/services/web-design-sydney", label: "Web design in Sydney" },
      { href: "/services/seo-local-visibility", label: "Local and technical SEO" },
      { href: "/services/website-maintenance", label: "Website maintenance services" },
      { href: "/guides/website-cost-australia", label: "Website cost guide" },
    ],
    serviceType: "Website design for trade businesses",
    areaServed: ["Sydney", "Australia"],
    lastModified: CONTENT_DATE,
  },
  {
    slug: "small-business-website-design",
    kind: "audience",
    title: "Small Business Websites",
    h1: "Website Design for Small Businesses",
    seoTitle: "Small Business Website Design | AB Web Studio",
    seoDescription: "Professional websites for Australian small businesses, designed to load fast, rank on Google and win enquiries. By AB Web Studio, Sydney.",
    eyebrow: "Small business",
    intro: "Small business website design should give a busy owner a site that explains the offer clearly, loads quickly on a phone and makes it easy for the right customer to get in touch. AB Web Studio designs and builds websites for small businesses in Sydney and across Australia, from focused service sites to online catalogues.",
    sections: [
      {
        id: "small-business-website-goals",
        eyebrow: "The brief",
        heading: "What a small business website needs to do",
        paragraphs: [
          "Most small business websites have four jobs. They explain what you offer in plain language, build enough trust for a stranger to contact you, give that person an easy way to do it, and help search engines understand who you serve and where.",
          "Getting those four things right matters more than the number of pages. A clear five-page site with a strong enquiry path usually outperforms a larger site that buries the phone number and repeats the same claims on every page.",
        ],
      },
      {
        id: "small-business-website-design-sydney",
        eyebrow: "Our approach",
        heading: "Small business website design in Sydney, without a template",
        paragraphs: [
          "We design each site around your customers and your offer, then build it in Next.js and TypeScript. Custom code keeps pages fast and lets the site grow with the business, without the plugin updates and theme limits that often come with template builders.",
          "Search readiness is part of the build, not an add-on: page titles and descriptions written for real searches, structured data, a sitemap, compressed images and a mobile-first layout. If you need help with the words, we also write website copy through a structured discovery conversation.",
        ],
      },
      {
        id: "small-business-website-inclusions",
        eyebrow: "What is included",
        heading: "What you get",
        paragraphs: ["A typical small business website project includes:"],
        points: [
          "Page structure and navigation planned around your services",
          "Custom, responsive design for phones, tablets and desktops",
          "An enquiry form delivered to your inbox, plus call and email links",
          "Technical SEO foundations and structured data",
          "Conversion tracking with Google Analytics 4, where you want it",
          "Launch checks across content, navigation and forms, with ongoing maintenance available afterwards",
        ],
      },
      {
        id: "grow-with-the-business",
        eyebrow: "Room to grow",
        heading: "A website that can grow with the business",
        paragraphs: [
          "Small businesses rarely stay the same size, and the website should not hold them back. Fresh Stop's grocery catalogue prepares a cart-based enquiry rather than a confirmed order. Gala Rentals needed a quick booking enquiry for weekly car hire, and Milestone Renovate is built around guided planning tools such as a renovation cost planner. Features like these can be scoped into the first build or added later without starting again.",
        ],
      },
      {
        id: "small-business-budget",
        eyebrow: "Budget & timing",
        heading: "Budgets and timelines",
        paragraphs: [
          `Basic small business websites start from ${STARTER_PRICE}, with the scope agreed before work begins. Custom projects cost more: focused custom service websites typically range from $2,000 to $4,000, while larger multi-page websites with custom interactions, content management or booking flows generally scope between $4,000 and $8,000+. You receive a fixed-price written proposal before any work begins, and most standard business websites go from discovery to launch in two to four weeks, depending on content readiness.`,
        ],
      },
    ],
    proofHeading: "Small business websites in Sydney",
    proofIntro: "Local Sydney businesses we have designed and built websites for, each with a full case study.",
    proof: [
      { slug: "fresh-stop", role: "Grocery catalogue with cart-based enquiries" },
      { slug: "on-call-trailers", role: "Trailer hire fleet comparison & booking" },
      { slug: "gala-rentals", role: "Weekly car hire booking enquiries" },
    ],
    faqs: [
      {
        question: "What pages does a small business website need?",
        answer: "Usually a homepage, a page for each main service, an about page, a contact page and a privacy policy. Case studies, FAQs or service-area pages are added where they help customers decide. We plan the structure with you before design starts.",
      },
      {
        question: "Can I update the website content myself?",
        answer: "It depends on how often your content changes. We can build in a content management system for regular updates, or handle content, pricing and catalogue changes for you as part of website maintenance.",
      },
      {
        question: "Do you write the website copy?",
        answer: "Yes, if you want us to. Through a structured discovery conversation we draw out what makes your business worth choosing, then write clear Australian English copy that guides visitors toward an enquiry.",
      },
      {
        question: "Will my small business website show up on Google?",
        answer: "Every site launches with technical SEO foundations, structured data and fast loading, which help search engines understand your business. No one can guarantee rankings, but a clear, fast site gives you the right starting point, and ongoing local SEO work can build on it.",
      },
      {
        question: "Can you redesign my existing website instead of starting again?",
        answer: "Yes. Website redesigns are a regular part of our work. We review what is working on your current site, keep the content and search value worth keeping, and rebuild the rest so it is faster and easier to use.",
      },
    ],
    contactService: "web-design-sydney",
    ctaLabel: "Start a Project",
    related: [
      { href: "/services/web-design-sydney", label: "Web design in Sydney" },
      { href: "/services/seo-local-visibility", label: "SEO services in Sydney" },
      { href: "/services/ecommerce-website-development", label: "Ecommerce website design" },
      { href: "/guides/website-cost-australia", label: "Website cost guide" },
    ],
    serviceType: "Small business website design",
    areaServed: ["Sydney", "Australia"],
    lastModified: CONTENT_DATE,
  },
  {
    slug: "web-design-parramatta",
    kind: "location",
    title: "Web Design Parramatta",
    h1: "Web Design in Parramatta",
    seoTitle: "Web Design Parramatta & Western Sydney | AB Web Studio",
    seoDescription: "Websites for Parramatta, Greystanes, Guildford and Western Sydney businesses: fast, search-ready and designed to turn local visits into enquiries.",
    eyebrow: "Parramatta · Western Sydney",
    // TODO(owner): confirm whether you meet Parramatta clients in person, and add any Parramatta client
    // work or local details here. Until then the copy promises only what applies to all Sydney projects.
    intro: "AB Web Studio provides web design in Parramatta and across Western Sydney: custom, fast websites for local businesses that want to be found by nearby customers and turn visits into enquiries. We are a Sydney studio, so Parramatta projects follow the same process, pricing and support as the rest of our Sydney work.",
    sections: [
      {
        id: "parramatta-businesses",
        eyebrow: "Local context",
        heading: "Web design in Parramatta, shaped around local customers",
        paragraphs: [
          "Parramatta is a business centre in its own right. Professional and financial services fill the CBD, the Westmead precinct anchors health and medical practices, Church Street brings hospitality and retail, and trades and light industrial businesses work out of surrounding suburbs such as Rydalmere and Camellia. Each of those customers searches differently, so the website has to match the decisions they make.",
          "A clinic needs clear services and booking information, a trade business needs a fast quote path, and a professional firm needs credibility and easy contact. We design around that decision rather than adapting a generic template.",
        ],
      },
      {
        id: "web-design-western-sydney",
        eyebrow: "Western Sydney",
        heading: "Web design for Western Sydney and local search",
        paragraphs: [
          "Being found by nearby customers depends on clear local signals: service-area information, consistent business details across your website and Google Business Profile, structured data and pages written for the places you actually serve. We build those foundations into every site and can extend them with ongoing local SEO work.",
          "We serve businesses in Parramatta, Harris Park, North Parramatta, Westmead, Rydalmere and Northmead; in Guildford, Greystanes, Merrylands, Granville, Wentworthville, South Wentworthville and Pemulwuy; in Auburn and Silverwater; and across Blacktown, Penrith, Liverpool, Bankstown, Castle Hill, Norwest and the Hills District. We also work with businesses elsewhere in Sydney and right across Australia.",
        ],
      },
      {
        id: "western-sydney-industries",
        eyebrow: "Who we build for",
        heading: "Websites for the businesses that keep Western Sydney moving",
        paragraphs: ["What a website needs to do depends on how your customers choose. Common starting points are:"],
        points: [
          "Tradespeople and builders: services, service area, project photos and a quick quote request",
          "Removalists and transport operators: booking or quote forms that capture the job details up front",
          "Retail businesses: a product catalogue or online store, with clear ordering and pick-up information",
          "Restaurants and cafés: menu, opening hours, location and a simple way to book or order",
          "Professional services: credibility, plain explanations of each service and easy contact",
          "Small and medium businesses with manual admin: custom booking systems, inventory management software and AI business automation",
        ],
      },
    ],
    proofHeading: "Sydney websites we have built",
    proofIntro: "We have not published a Parramatta case study yet. These are Sydney businesses we designed and built websites for.",
    proof: [
      { slug: "decent-development", role: "Sydney construction project gallery" },
      { slug: "fresh-stop", role: "Rockdale & Riverwood grocery catalogue" },
      { slug: "on-call-trailers", role: "Haberfield trailer hire bookings" },
    ],
    faqs: [
      {
        question: "Do you work with businesses in Parramatta?",
        answer: "Yes. AB Web Studio is based in Sydney and works with businesses across Parramatta, Western Sydney and the rest of Australia, using the same process, written proposal and support for every project.",
      },
      {
        question: "Can you help my Parramatta business appear in local search?",
        answer: "Yes. We build local search foundations into the site, including service-area information, structured data and consistent business details, and can follow up with ongoing local SEO. No one can guarantee rankings, but these foundations give search engines a clear picture of where you work.",
      },
      {
        question: "How much does web design in Parramatta cost?",
        answer: `The same as our other Sydney projects. Basic small business websites start from ${STARTER_PRICE}, focused custom service websites typically range from $2,000 to $4,000, and larger multi-page sites with custom interactions or booking flows generally scope between $4,000 and $8,000+, confirmed in a fixed-price written proposal.`,
      },
      {
        question: "Can you redesign our existing Parramatta business website?",
        answer: "Yes. We review your current site, keep the content and search value worth keeping, and rebuild the rest so it loads faster, reads more clearly and makes enquiries easier.",
      },
    ],
    contactService: "web-design-sydney",
    ctaLabel: "Start a Project",
    related: [
      { href: "/services/web-design-sydney", label: "Web design in Sydney" },
      { href: "/services/web-design-penrith", label: "Web design in Penrith" },
      { href: "/services/seo-local-visibility", label: "Local SEO in Sydney" },
      { href: "/services/web-design-for-tradies", label: "Websites for tradies" },
      { href: "/services/small-business-website-design", label: "Small business website design" },
      { href: "/services/ecommerce-website-development", label: "Ecommerce website development" },
      { href: "/services/custom-software-business-systems", label: "Custom business software and AI automation" },
    ],
    serviceType: "Website design and development",
    areaServed: [
      "Parramatta", "Guildford", "Greystanes", "Merrylands", "Granville", "Wentworthville", "South Wentworthville",
      "Pemulwuy", "Auburn", "Silverwater", "Blacktown", "Penrith", "Liverpool", "Bankstown", "Castle Hill", "Norwest",
      "Western Sydney", "Sydney", "Australia",
    ],
    lastModified: "2026-12-06",
  },
  {
    slug: "web-design-penrith",
    kind: "location",
    title: "Web Design Penrith",
    h1: "Web Design in Penrith",
    seoTitle: "Web Design Penrith | AB Web Studio",
    seoDescription: "Custom website design and development for Penrith businesses. Premium, fast, search-ready sites from Sydney's AB Web Studio.",
    eyebrow: "Penrith · Nepean · Blue Mountains",
    // TODO(owner): confirm whether you meet Penrith clients in person, and add any Penrith client work or
    // local details here. Until then the copy promises only what applies to all Sydney projects.
    intro: "AB Web Studio offers web design in Penrith for businesses across the Nepean region and the lower Blue Mountains: custom, fast and search-ready websites built to bring in local enquiries. Penrith projects follow the same process, pricing and support as all of our Sydney work.",
    sections: [
      {
        id: "penrith-businesses",
        eyebrow: "Local context",
        heading: "Web design in Penrith for local businesses",
        paragraphs: [
          "Penrith's economy leans on construction and trades, transport and automotive services along the M4, retail around the city centre, and visitors heading for the Nepean River and the Blue Mountains. With the Western Sydney International Airport development nearby, many local businesses are competing for attention from new residents and new projects.",
          "For trade and transport businesses that usually means a mobile-first site with clear services, a visible service area and a quick quote path. For retail and hospitality, it means opening details, location information and a reason to visit, all fast enough to load on the way there.",
        ],
      },
      {
        id: "penrith-local-search",
        eyebrow: "Local search",
        heading: "Built to be found around Penrith",
        paragraphs: [
          "We build local search foundations into every site: service-area pages where they help, consistent business details for your website and Google Business Profile, structured data and page titles that match how people search. Nearby areas we cover include Kingswood, Jamisontown, Emu Plains, Glenmore Park, St Marys, Cranebrook, Werrington and the lower Blue Mountains, as well as the rest of Sydney and Australia.",
          "Builders, removalists, restaurants, professional services and other small businesses between Penrith and Blacktown get the same process, and custom booking or inventory systems can be scoped alongside the website.",
        ],
      },
      {
        id: "penrith-website-inclusions",
        eyebrow: "What is included",
        heading: "What a Penrith business website includes",
        paragraphs: ["Each project is scoped to the way your customers find and contact you. It usually covers:"],
        points: [
          "Service pages for the work you want more of",
          "Quote, booking or enquiry forms delivered to your inbox",
          "Click-to-call buttons and directions that work on any phone",
          "Technical SEO foundations, structured data and fast loading",
        ],
      },
    ],
    proofHeading: "Trade and Sydney websites we have built",
    proofIntro: "We have not published a Penrith case study yet. These projects show the kind of trade, transport and local-service websites we build.",
    proof: [
      { slug: "decent-development", role: "Sydney construction project gallery" },
      { slug: "aftab-sons-transport", role: "Truck transport services & quotes" },
      { slug: "on-call-trailers", role: "Sydney trailer hire fleet & bookings" },
    ],
    faqs: [
      {
        question: "Do you build websites for businesses in Penrith?",
        answer: "Yes. AB Web Studio is a Sydney studio working with businesses in Penrith, the Nepean region, the lower Blue Mountains and across Australia, with the same process and written proposal for every project.",
      },
      {
        question: "Is a website worth it for a Penrith trade business?",
        answer: "For most trades, yes. Customers searching for a local tradie usually compare a few websites before calling. A fast site that shows your services, your service area and a quick quote path makes your business the easy choice.",
      },
      {
        question: "What does a Penrith business website cost?",
        answer: `Basic small business websites start from ${STARTER_PRICE}, focused custom service websites typically range from $2,000 to $4,000, and larger multi-page sites with custom interactions or booking flows generally scope between $4,000 and $8,000+. Pricing is the same wherever you are in Sydney and is confirmed in a fixed-price written proposal.`,
      },
      {
        question: "Can you look after the website after launch?",
        answer: "Yes. Website maintenance can cover content updates, dependency and security updates, technical health checks and performance work, either as an ongoing arrangement or in focused blocks.",
      },
    ],
    contactService: "web-design-sydney",
    ctaLabel: "Start a Project",
    related: [
      { href: "/services/web-design-sydney", label: "Web design in Sydney" },
      { href: "/services/web-design-parramatta", label: "Web design in Parramatta and Western Sydney" },
      { href: "/services/web-design-for-tradies", label: "Websites for tradies" },
      { href: "/services/seo-local-visibility", label: "Local SEO in Sydney" },
      { href: "/services/website-maintenance", label: "Website maintenance services" },
    ],
    serviceType: "Website design and development",
    areaServed: ["Penrith", "Western Sydney", "Sydney"],
    lastModified: "2026-12-06",
  },
] as const satisfies readonly LandingDefinition[];

export const guidePages = [
  {
    slug: "website-cost-australia",
    kind: "guide",
    title: "Website Cost Guide",
    h1: "How Much Does a Website Cost in Australia?",
    seoTitle: "How Much Does a Website Cost in Australia? | AB Web Studio",
    seoDescription: "What drives website pricing in Australia: page count, custom design, ecommerce, SEO and maintenance, explained by a Sydney web studio.",
    eyebrow: "Guide · Website pricing",
    intro: "How much does a website cost in Australia? The honest answer is that it depends less on the number of pages than on what the site has to do for your business. This guide explains the factors that move the price, shows the typical ranges for our own projects, and covers the costs that continue after launch.",
    sections: [
      {
        id: "typical-ranges",
        eyebrow: "The short answer",
        heading: "What website costs in Australia look like: typical ranges",
        paragraphs: [
          // TODO(owner): these ranges mirror the published service FAQs; confirm they are current before each pricing change.
          "These are the typical ranges for AB Web Studio projects. They are the same ranges published on our service pages, and every project is confirmed in a fixed-price written proposal before work begins.",
        ],
        points: [
          `Basic small business websites: from ${STARTER_PRICE}, with the scope agreed before work begins`,
          "Focused custom service websites and landing platforms: $2,000 to $4,000",
          "Larger multi-page websites with custom interactions, content management or booking flows: $4,000 to $8,000+",
          "Product catalogue websites and quote-driven storefronts: $3,500 to $6,000",
          "Full ecommerce platforms with payments, inventory syncing and custom filtering: $6,000 to $12,000+",
          "Technical SEO audits and on-page implementation: $1,500 to $3,500",
          "Focused internal tools and custom business systems: from $4,000 to $8,000, with larger platforms scoped between $8,000 and $18,000+",
        ],
      },
      {
        id: "cost-factors",
        eyebrow: "What drives the price",
        heading: "The factors that decide what a website costs",
        paragraphs: [
          "Two websites with the same number of pages can be priced very differently. These are the factors that make the biggest difference:",
        ],
        points: [
          "Custom design or template: a custom design is planned around your customers and brand, while a template trades flexibility for a lower starting cost",
          "Functionality: quote calculators, booking enquiries, catalogues, member areas and integrations all add design, build and testing time",
          "Content: whether you supply finished copy and photography, or need copywriting and content planning as part of the project",
          "Page count and structure: each unique page type needs its own design and content, while repeating layouts cost less",
          "Ecommerce: the number of products, how they are filtered, payment options and connections to stock or accounting systems",
          "Search readiness: technical SEO, structured data and performance work built in from the start rather than retrofitted",
        ],
      },
      {
        id: "ecommerce-costs",
        eyebrow: "Online stores",
        heading: "What an ecommerce website costs",
        paragraphs: [
          "Ecommerce sites cost more because more has to work correctly every time: product data, filtering, carts, payments, shipping rules and order notifications. Not every business needs full checkout on day one. Some of our clients, such as Adelaide Wholesale Tyres and Fresh Stop, use cart-based quote or enquiry requests, and online payment can be added when retail buyers need it. Starting with the purchase path your customers actually use is often the best way to control the first budget.",
        ],
      },
      {
        id: "ongoing-costs",
        eyebrow: "After launch",
        heading: "Ongoing costs after the website goes live",
        paragraphs: [
          "A website has running costs as well as a build cost. Plan for domain registration, hosting and any paid services the site connects to, such as email delivery or booking tools. Most of these are billed monthly or annually by the provider.",
          // TODO(owner): add real maintenance plan pricing if you decide to publish it.
          "Then there is care: content changes, framework and security updates, technical health checks and performance work. Some businesses prefer an ongoing monthly care plan, while smaller brochure sites often book focused improvement blocks when they need them.",
        ],
      },
      {
        id: "compare-quotes",
        eyebrow: "Comparing quotes",
        heading: "How to compare website quotes",
        paragraphs: ["Website quotes are hard to compare because they rarely include the same things. Before you choose, ask each provider:"],
        points: [
          "Which pages, features and integrations are included, and which are extra",
          "Who writes the content and who supplies the images",
          "Whether the domain, hosting and analytics accounts are registered in your name",
          "What SEO, performance and accessibility work is included at launch",
          "How many rounds of revisions are included, and what support looks like after launch",
        ],
      },
      {
        id: "how-we-price",
        eyebrow: "Our pricing",
        heading: "How AB Web Studio prices a project",
        paragraphs: [
          "We start with a conversation about your goals, existing content and the features you need. You then receive a fixed-price written proposal that sets out the deliverables, responsibilities and cost before any work begins. If your budget is fixed, tell us early: we can recommend what to build first and what can wait for a later stage.",
        ],
      },
    ],
    proof: [],
    faqs: [
      {
        question: "Why do website quotes vary so much in Australia?",
        answer: "Quotes cover very different amounts of work. One may be a template with your logo added, another a custom design with copywriting, SEO foundations and integrations. Comparing the inclusions line by line usually explains most of the difference.",
      },
      {
        question: "Is a cheap template website good enough?",
        answer: "Sometimes. If you need a simple online presence quickly, a template can work. It becomes limiting when you need custom features, faster loading or a structure built around how your customers search and decide.",
      },
      {
        question: "Do I have to pay monthly for a website?",
        answer: "You will usually pay ongoing costs for the domain, hosting and any connected services. Maintenance is optional but recommended for sites that change often or handle enquiries and orders; it can be ongoing or booked in focused blocks.",
      },
      {
        question: "Does SEO cost extra?",
        answer: "Technical SEO foundations are part of every AB Web Studio build. Deeper work, such as a full technical SEO audit, local search expansion or ongoing content, is scoped separately, typically from $1,500 to $3,500 for a fixed-scope project.",
      },
      {
        question: "How long does it take to build a website?",
        answer: "Most standard business websites move from discovery to launch in two to four weeks, depending on content readiness and custom functionality. Ecommerce sites and custom systems take longer and are delivered in clear milestones.",
      },
    ],
    contactService: null,
    ctaLabel: "Get a Fixed-Price Proposal",
    related: [
      { href: "/services/web-design-sydney", label: "Web design in Sydney" },
      { href: "/services/small-business-website-design", label: "Small business website design" },
      { href: "/services/ecommerce-website-development", label: "Ecommerce website design" },
      { href: "/services/website-maintenance", label: "Website maintenance services" },
    ],
    lastModified: CONTENT_DATE,
  },
] as const satisfies readonly LandingDefinition[];

export type LandingPage = (typeof landingPages)[number] | (typeof guidePages)[number];

export function findLandingPage(slug: string) {
  return landingPages.find((page) => page.slug === slug);
}

export function findGuidePage(slug: string) {
  return guidePages.find((page) => page.slug === slug);
}

/** Site-relative URL path for a landing page or guide. */
export function landingPath(page: Pick<LandingDefinition, "kind" | "slug">): string {
  return page.kind === "guide" ? `/guides/${page.slug}` : `/services/${page.slug}`;
}

export function landingContactHref(page: Pick<LandingDefinition, "contactService">): string {
  return page.contactService ? `/contact?service=${encodeURIComponent(page.contactService)}` : "/contact";
}

/** Every landing page and guide, for the sitemap, footer and services index. */
export const allLandingPages: readonly LandingPage[] = [...landingPages, ...guidePages];
