import type { CSSProperties } from "react";
import { getDeviceShots } from "./work/device-shots";
import Link from "next/link";
import { CalendarDays, ChartNoAxesCombined, CodeXml, PanelsTopLeft, Phone, Settings, ShoppingBag, Star, Workflow } from "lucide-react";
import { ContactForm } from "./components/ContactForm";
import { HomeFaqSection } from "./components/HomeFaqSection";
import { HomePricingSection } from "./components/HomePricingSection";
import { HomeStudioFeature } from "./components/HomeStudioFeature";
import { PortfolioSection } from "./components/PortfolioSection";
import { ProcessSection } from "./components/ProcessSection";
import { SectionEyebrow } from "./components/SectionEyebrow";
import { SocialProof } from "./components/SocialProof";
import { TickerToggle } from "./components/cinematic/TickerToggle";
import { HeroProjectStage } from "./components/home/FeaturedProject";
import { PageTransition } from "./components/motion/PageTransition";
import { EnquirySection } from "./components/studio/EnquirySection";
import { StudioAbout } from "./components/studio/StudioAbout";
import { ArrowIcon } from "./icons";
import { STARTER_PRICE } from "./pricing";
import { projects, type Project } from "./project-data";
import { projectArtworkRatio } from "./project-artwork";
import { artworkDimensions } from "./artwork-dimensions";
import { servicePages } from "./services/service-data";
import { SiteHeader } from "./site-chrome";
import { siteConfig } from "./site-config";
import { SiteFooter } from "./site-footer";
import { socialProofData } from "./testimonials-data";

// Prioritise verified commercial examples first in the hero showcase while preserving the full registry.
const heroPriority = [
  "mrk-removals-adelaide",
  "fresh-stop",
  "adelaide-wholesale-tyres",
  "on-call-trailers",
];

const orderedHeroProjects: Project[] = [
  ...heroPriority.flatMap((slug) => {
    const found = projects.find((project) => project.slug === slug);
    return found ? [found] : [];
  }),
  ...projects.filter((project) => !heroPriority.includes(project.slug)),
];

const heroProjects = orderedHeroProjects.map((project) => ({
  slug: project.slug,
  ...getDeviceShots(project),
  goal: project.goals[0],
  liveUrl: !project.destination && project.url.startsWith("https://") ? project.url : undefined,
  name: project.titleName ?? project.name,
  sector: project.sector,
  image: project.image,
  alt: project.alt,
  ...artworkDimensions(projectArtworkRatio(project)),
}));

const serviceNeeds = [
  {
    icon: PanelsTopLeft,
    title: "Small business websites",
    forWho: "Trades, builders, removalists and local service businesses.",
    summary: "Mobile-first sites that clearly explain what you offer, where you work and how to call or request a quote.",
    links: [
      { href: "/services/small-business-website-design", label: "Small business websites" },
      { href: "/services/web-design-for-tradies", label: "Websites for tradies" },
    ],
  },
  {
    icon: CodeXml,
    title: "Custom website development",
    forWho: "Businesses outgrowing rigid templates or needing stronger conversion.",
    summary: "Custom UX, design, messaging and Next.js engineering built directly with your developer around your customer journey.",
    links: [
      { href: "/services/web-design-sydney", label: "Web design Sydney" },
      { href: "/services/branding-content", label: "Branding & content" },
    ],
  },
  {
    icon: ShoppingBag,
    title: "Online stores & catalogues",
    forWho: "Wholesalers, retailers and suppliers selling products or taking trade orders.",
    summary: "Fast searchable product catalogues, cart-based quote enquiries and online checkout built for mobile buyers.",
    links: [{ href: "/services/ecommerce-website-development", label: "E-commerce development" }],
  },
  {
    icon: CalendarDays,
    title: "Booking & hire systems",
    forWho: "Trailer hire, rentals, transport and appointment-based businesses.",
    summary: "Side-by-side fleet comparisons, clear pricing tables and direct booking or quote workflows tailored to each job.",
    links: [{ href: "/contact?service=web-design-sydney#project-enquiry", label: "Discuss a booking flow" }],
  },
  {
    icon: Workflow,
    title: "Business software & automation",
    forWho: "Teams juggling spreadsheets, quotes, stock control and manual admin.",
    summary: "Role-protected dashboards, inventory systems and workflow automation with a person reviewing key approvals.",
    links: [{ href: "/services/custom-software-business-systems", label: "AI automation & systems" }],
  },
  {
    icon: ChartNoAxesCombined,
    title: "SEO & digital marketing",
    forWho: "Businesses wanting more local search visibility and measurable enquiries.",
    summary: "Technical SEO, local suburb relevance, structured data, campaign landing pages and privacy-respecting conversion tracking.",
    links: [
      { href: "/services/seo-local-visibility", label: "SEO & local visibility" },
      { href: "/services/digital-marketing", label: "Digital marketing" },
    ],
  },
  {
    icon: Settings,
    title: "Website maintenance",
    forWho: "Owners needing dependable care for an existing website or catalogue.",
    summary: "Content updates, technical fixes, hosting support, broken-link checks and performance improvements after launch.",
    links: [{ href: "/services/website-maintenance", label: "Website maintenance" }],
  },
] as const;

const heroHeadline = "Websites built to generate more enquiries.";


const trustItems = [
  "Work directly with your developer",
  "Fixed-price written quotes",
  `${projects.length} real client case studies`,
  "Sydney-based, serving Australia-wide",
] as const;

export default function AgencyHome({ currentYear, fontClassName = "" }: { currentYear: number; fontClassName?: string }) {
  const rating = socialProofData.googleRating;

  return (
    <div className={`site-home${fontClassName ? ` ${fontClassName}` : ""}`}>
      <link rel="preload" as="image" href="/cinematic/sydney-plate-harbour.webp" media="(max-width: 960px)" fetchPriority="high" />
      <link rel="preload" as="image" href="/cinematic/sydney-plate-skyline.webp" media="(min-width: 961px)" fetchPriority="high" />
      <SiteHeader />
      <PageTransition>
        <main id="main-content" className="folio-home">
          {/* 1. Hero and primary enquiry CTA */}
          <div className="folio-hero home-hero phase-five" data-scene="hero" data-in-view="true">
            <div className="home-hero-grid">
              <section className="harbour-scene" aria-labelledby="hero-heading">
                <div className="container folio-hero-copy home-hero-intro">
                  <h1 id="hero-heading">{heroHeadline}</h1>
                  <p className="content-lead">
                    I design and build custom websites, online stores and business software for Australian businesses.
                  </p>
                  <div className="content-actions folio-hero-actions">
                    <Link prefetch={false} className="button button-primary" href="#project-enquiry" data-magnetic>
                      <span>Get a free quote <ArrowIcon direction="right" /></span>
                    </Link>
                    <a className="button button-ghost" href="#work">
                      Explore my work <ArrowIcon direction="down-right" />
                    </a>
                  </div>
                  <p className="harbour-location">Sydney-based web developer serving Australia</p>
                  <ul className="home-hero-meta" aria-label="Key details">
                    <li><Link href="/studio" prefetch={false}>Enter Virtual Studio <ArrowIcon /></Link></li>
                    <li>
                      <Link href="#pricing">Starter websites from {STARTER_PRICE}</Link>
                    </li>
                    {rating && (
                      <li>
                        <Link href="#testimonials">
                          <Star size={14} className="home-hero-star" fill="currentColor" aria-hidden="true" />
                          {rating.ratingValue.toFixed(1)} from {rating.reviewCount} Google reviews
                        </Link>
                      </li>
                    )}
                    <li>
                      <a href={`tel:${siteConfig.phoneInternational}`}>
                        <Phone size={14} aria-hidden="true" />
                        {siteConfig.phoneDisplay}
                      </a>
                    </li>
                  </ul>
                </div>
              </section>
              <div className="container folio-hero-art">
                <HeroProjectStage items={heroProjects} />
              </div>
            </div>
          </div>

          {/* 2. Genuine client roster and trust signals */}
          <section className="folio-ticker folio-ticker--clients band-alt" data-scene="ticker" aria-label="Recent clients">
            <noscript><style>{`
              .folio-ticker-inner { display: block; padding-block: 10px; }
              .folio-ticker-control, .folio-ticker-group[aria-hidden="true"] { display: none; }
              .folio-ticker-window { mask-image: none; }
              .folio-ticker-track { display: block; width: auto; min-width: 0; }
              .folio-ticker-group { flex-wrap: wrap; row-gap: 10px; }
              .folio-ticker-group li { padding-inline: 10px; }
            `}</style></noscript>
            <div className="container">
              <div className="folio-ticker-inner">
                <p className="folio-ticker-label">Recent clients</p>
                <TickerToggle className="folio-ticker-control" />
                <div className="folio-ticker-window">
                  <div id="services-ticker-track" className="folio-ticker-track">
                    {[0, 1].map((copy) => (
                      <ul className="folio-ticker-group" role="list" key={copy} aria-hidden={copy === 1 || undefined}>
                        {projects.map(({ slug, name }) => (
                          <li key={slug}>
                            <Link href={`/work/${slug}`} prefetch={false} tabIndex={copy === 1 ? -1 : undefined}>{name}</Link>
                          </li>
                        ))}
                      </ul>
                    ))}
                  </div>
                </div>
              </div>
              <ul className="trust-strip" role="list" aria-label="Why work with AB Web Studio">
                {trustItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* 3. Featured client projects */}
          <PortfolioSection />

          {/* 4. Services by business need */}
          <section id="services" data-scene="services" className="home-services band-alt folio-section" aria-labelledby="services-heading">
            <div className="container">
              <header className="folio-chapter-head">
                <div className="folio-heading">
                  <SectionEyebrow section="services" />
                  <h2 id="services-heading" data-animate="heading">Services built around business needs.</h2>
                  <p className="content-lead">
                    Clear, practical services designed to bring in calls, quote requests, online orders and smoother day-to-day operations.
                  </p>
                </div>
                <Link className="text-link" href="/services" prefetch={false}>
                  View all {servicePages.length} services <ArrowIcon direction="right" />
                </Link>
              </header>

              <ul className="service-needs-grid" role="list">
                {serviceNeeds.map((need, index) => (
                  <li
                    key={need.title}
                    className="service-need-card"
                    data-animate="service-row"
                    style={{ "--stagger": index } as CSSProperties}
                  >
                    <need.icon className="service-illustration" aria-hidden="true" />
                    <h3>{need.title}</h3>
                    <p className="service-need-for">For: {need.forWho}</p>
                    <p className="service-need-summary mobile-details--desktop">{need.summary}</p>
                    <details className="mobile-details-disclosure service-need-disclosure">
                      <summary>
                        <span>Details</span>
                        <span className="faq-mark" aria-hidden="true">+</span>
                      </summary>
                      <p className="service-need-summary">{need.summary}</p>
                    </details>
                    <div className="service-need-links">
                      {need.links.map((link) => (
                        <Link key={link.href + link.label} href={link.href} prefetch={false}>
                          {link.label} <ArrowIcon direction="right" />
                        </Link>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 5. Transparent pricing */}
          <HomePricingSection />

          {/* 6. Meet the developer */}
          <StudioAbout id="about" showStudioLink eyebrow={<SectionEyebrow section="about" />} />

          {/* 7. How the process works */}
          <ProcessSection />

          {/* 8. Genuine testimonials */}
          <SocialProof showHomeEyebrow />

          {/* 9. Interactive demos and Virtual Studio (sparing dark band) */}
          <HomeStudioFeature />

          {/* 10. Frequently asked questions */}
          <HomeFaqSection />

          {/* 11. Final enquiry section */}
          <EnquirySection
            id="contact"
            showIndex={false}
            showNextSteps
            before={<SectionEyebrow section="contact" />}
          >
            <ContactForm simplified />
          </EnquirySection>
        </main>
      </PageTransition>
      <SiteFooter currentYear={currentYear} home />
    </div>
  );
}
