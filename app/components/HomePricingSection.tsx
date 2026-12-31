import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowIcon } from "../icons";
import { LARGER_PLATFORM_RANGE, STARTER_PRICE } from "../pricing";
import { SectionEyebrow } from "./SectionEyebrow";

interface PricingTier {
  id: string;
  name: string;
  badge?: string;
  featured?: boolean;
  price: string;
  subPrice?: string;
  forWho: string;
  included: readonly string[];
  excluded: string;
  ongoing: string;
  ctaLabel: string;
  ctaHref: string;
}

const tiers: readonly PricingTier[] = [
  {
    id: "starter-website",
    name: "Starter Website",
    price: `From ${STARTER_PRICE}`,
    subPrice: "Scope confirmed in writing",
    forWho: "Basic small business websites for sole traders and new businesses needing a clear, fast online presence.",
    included: [
      "Mobile-first responsive layout",
      "Contact details and enquiry form",
      "Foundational on-page SEO setup",
      "Fixed-price written scope before starting",
    ],
    excluded: "Custom software, online checkout, extensive copywriting and third-party licences.",
    ongoing: "Domain registration and hosting are billed separately by the provider.",
    ctaLabel: "Ask about a starter site",
    ctaHref: "/contact?service=web-design-sydney&budget=Under%20%241%2C000",
  },
  {
    id: "custom-website",
    name: "Custom Business Website",
    badge: "Most popular",
    featured: true,
    price: "$2,000 – $4,000",
    subPrice: "Larger multi-page sites: $4,000 – $8,000+",
    forWho: "Growing Australian businesses, trades, builders and service companies wanting more qualified calls and quote requests.",
    included: [
      "Custom UX, design and Next.js build",
      "Conversion-focused service and quote pages",
      "LocalBusiness structured data & sitemap",
      "Optional booking flows, calculators or CMS",
    ],
    excluded: "Full e-commerce payment sync and custom internal databases unless quoted.",
    ongoing: "Domain, hosting and optional website maintenance plan.",
    ctaLabel: "Get a custom quote",
    ctaHref: "/contact?service=web-design-sydney&budget=%242%2C000%E2%80%93%244%2C000",
  },
  {
    id: "online-store",
    name: "Online Stores & Catalogues",
    price: "$3,500 – $6,000",
    subPrice: "Full e-commerce platforms: $6,000 – $12,000+",
    forWho: "Wholesalers, retailers and suppliers ready to showcase products, capture cart enquiries or sell online.",
    included: [
      "Searchable product and category catalogue",
      "Cart-based quote enquiries or online checkout",
      "Mobile-first browsing and stock filtering",
      "Order notifications and search structure",
    ],
    excluded: "Merchant gateway fees, product photography and ERP integrations unless scoped.",
    ongoing: "Domain, hosting, database/payment provider fees and optional care.",
    ctaLabel: "Quote an online store",
    ctaHref: "/contact?service=ecommerce-website-development&budget=%244%2C000%E2%80%93%248%2C000",
  },
  {
    id: "business-software",
    name: "Software & Automation",
    price: "$4,000 – $8,000",
    subPrice: `Larger platforms: ${LARGER_PLATFORM_RANGE}`,
    forWho: "Operations teams replacing spreadsheets with role-protected portals, inventory control or workflow automation.",
    included: [
      "Role-based staff dashboards & access control",
      "PostgreSQL / Supabase data architecture",
      "Quotes, invoices, stock or dispatch workflows",
      "Automation steps with human review",
    ],
    excluded: "Third-party SaaS subscriptions and ongoing hardware/support unless agreed.",
    ongoing: "Cloud database/hosting costs and optional enhancement blocks.",
    ctaLabel: "Scope your system",
    ctaHref: "/contact?service=custom-software-business-systems&budget=%244%2C000%E2%80%93%248%2C000",
  },
] as const;

const additionalScopes = [
  ["Technical SEO & on-page implementation", "$1,500 – $3,500", "/services/seo-local-visibility"],
  ["Copywriting & messaging architecture", "$1,200 – $2,500", "/services/branding-content"],
  ["Campaign landing pages & tracking", "$1,500 – $3,500", "/services/digital-marketing"],
  ["Website maintenance & support", "Quoted after review", "/services/website-maintenance"],
] as const;

export function HomePricingSection() {
  return (
    <section
      id="pricing"
      data-scene="pricing"
      className="home-pricing band-white folio-section"
      aria-labelledby="pricing-heading"
      data-track-view="pricing_section"
    >
      <span className="scene-grain" aria-hidden="true" />
      <div className="container">
        <header className="folio-chapter-head">
          <div className="folio-heading">
            <SectionEyebrow section="pricing" />
            <h2 id="pricing-heading" data-animate="heading">Transparent <em>pricing.</em></h2>
            <p className="content-lead">
              Every project is quoted in writing before work begins. Compare indicative ranges below — from basic starter websites to custom systems.
            </p>
          </div>
          <Link className="text-link" href="/guides/website-cost-australia#starter-websites" prefetch={false}>
            Full pricing guide <ArrowIcon />
          </Link>
        </header>

        <div className="pricing-grid" role="list" aria-label="Indicative project pricing tiers">
          {tiers.map((tier, index) => (
            <div
              key={tier.id}
              role="listitem"
              data-animate="pricing-card"
              style={{ "--stagger": index } as CSSProperties}
              className={`pricing-card${tier.featured ? " pricing-card--featured" : ""}`}
            >
              <div className="pricing-card-head">
                <div className="pricing-title-row">
                  <h3>{tier.name}</h3>
                  {tier.badge && <span className="pricing-badge">{tier.badge}</span>}
                </div>
                <p className="pricing-amount">{tier.price}</p>
                {tier.subPrice && <p className="pricing-sub">{tier.subPrice}</p>}
              </div>

              <p className="pricing-for">{tier.forWho}</p>

              <ul className="pricing-list" aria-label={`${tier.name} inclusions`}>
                {tier.included.map((item, itemIndex) => (
                  <li key={item} style={{ "--tick-idx": itemIndex } as CSSProperties}>{item}</li>
                ))}
              </ul>

              <dl className="pricing-notes pricing-notes--desktop">
                <div>
                  <dt>Not included</dt>
                  <dd>{tier.excluded}</dd>
                </div>
                <div>
                  <dt>Ongoing costs</dt>
                  <dd>{tier.ongoing}</dd>
                </div>
              </dl>

              <details className="pricing-notes-disclosure">
                <summary>
                  <span>Not included &amp; ongoing costs</span>
                  <span className="faq-mark" aria-hidden="true">+</span>
                </summary>
                <dl className="pricing-notes">
                  <div>
                    <dt>Not included</dt>
                    <dd>{tier.excluded}</dd>
                  </div>
                  <div>
                    <dt>Ongoing costs</dt>
                    <dd>{tier.ongoing}</dd>
                  </div>
                </dl>
              </details>

              <Link
                className={`button ${tier.featured ? "button-primary" : "button-ghost"} pricing-cta`}
                href={`${tier.ctaHref}#project-enquiry`}
                prefetch={false}
              >
                {tier.ctaLabel} <ArrowIcon direction="right" />
              </Link>
            </div>
          ))}
        </div>

        <div className="pricing-addons" aria-label="Additional fixed-scope services">
          <p className="pricing-addons-label">Additional project scopes</p>
          <ul role="list">
            {additionalScopes.map(([name, range, href]) => (
              <li key={name}>
                <Link href={href} prefetch={false}>
                  <span>{name}</span>
                  <strong>{range}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
