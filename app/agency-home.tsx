import Link from "next/link";
import { ContactForm } from "./components/ContactForm";
import { HomeServiceGroup } from "./components/HomeServiceGroup";
import { HomeStudioFeature } from "./components/HomeStudioFeature";
import { PortfolioSection } from "./components/PortfolioSection";
import { ProcessSection } from "./components/ProcessSection";
import { SectionEyebrow } from "./components/SectionEyebrow";
import { SocialProof } from "./components/SocialProof";
import { TickerToggle } from "./components/cinematic/TickerToggle";
import { HarbourFerry } from "./components/home/HarbourFerry";
import { HeroProjectStage } from "./components/home/FeaturedProject";
import { PageTransition } from "./components/motion/PageTransition";
import { EnquirySection } from "./components/studio/EnquirySection";
import { StudioAbout } from "./components/studio/StudioAbout";
import { ArrowIcon } from "./icons";
import { STARTER_PRICE } from "./pricing";
import { projects, type Project } from "./project-data";
import { projectArtworkRatio } from "./project-artwork";
import { artworkDimensions } from "./artwork-dimensions";
import { findService, serviceDisciplines, serviceIndexNumber, servicePages } from "./services/service-data";
import { SiteHeader } from "./site-chrome";
import { SiteFooter } from "./site-footer";

// Send only the fields needed by the manual showcase to the client.
const heroProjects = projects.map((project: Project) => ({
  slug: project.slug,
  name: project.titleName ?? project.name,
  image: project.image,
  alt: project.alt,
  ...artworkDimensions(projectArtworkRatio(project)),
}));

export default function AgencyHome({ currentYear, fontClassName = "" }: { currentYear: number; fontClassName?: string }) {
  return (
    <div className={`gilt-home harbour-home${fontClassName ? ` ${fontClassName}` : ""}`}>
      <SiteHeader />
      <PageTransition>
        <main id="main-content" className="folio-home">
          <section className="folio-hero gilt-hero noir-hero" aria-labelledby="hero-heading">
            <div className="container gilt-hero-grid">
              <div className="folio-hero-copy gilt-hero-intro">
                <p className="eyebrow">Sydney web studio</p>
                <h1 id="hero-heading" aria-label="Custom websites, online stores and AI apps.">
                  <span>Custom websites,</span> <span className="hero-console-accent"><em>online stores</em> and</span> <span>AI apps.</span>
                </h1>
                <p className="content-lead">Designed and built in Sydney for Australian businesses.</p>
                <Link className="noir-price" href="/guides/website-cost-australia#starter-websites" prefetch={false}>From {STARTER_PRICE}</Link>
                <div className="content-actions folio-hero-actions">
                  <a className="button button-primary" href="#contact" data-magnetic>Start your project <ArrowIcon /></a>
                  <a className="button button-ghost" href="#work">Explore case studies <ArrowIcon direction="down-right" /></a>
                </div>
                <HarbourFerry />
              </div>
              <div className="folio-hero-art">
                <HeroProjectStage items={heroProjects} />
              </div>
            </div>
          </section>

          <section className="folio-ticker folio-ticker--clients" aria-label="Recent clients">
            <noscript><style>{`
              .folio-ticker-inner { display: block; padding-block: 10px; }
              .folio-ticker-control, .folio-ticker-group[aria-hidden="true"] { display: none; }
              .folio-ticker-window { mask-image: none; }
              .folio-ticker-track { display: block; width: auto; min-width: 0; }
              .folio-ticker-group { flex-wrap: wrap; row-gap: 10px; }
              .folio-ticker-group li { padding-inline: 10px; }
            `}</style></noscript>
            <div className="container folio-ticker-inner">
              {/* The label precedes the control: the marquee starts from `.folio-ticker-control + .folio-ticker-window`. */}
              <p className="folio-ticker-label">Recent clients</p>
              <TickerToggle className="folio-ticker-control" />
              <div className="folio-ticker-window">
                <div id="services-ticker-track" className="folio-ticker-track">
                  {[0, 1].map(copy => (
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
          </section>

          <PortfolioSection />

          <section id="services" className="paper folio-section folio-services-home" aria-labelledby="services-heading">
            <div className="container folio-grid">
              <header className="folio-heading folio-services-heading">
                <SectionEyebrow section="services" />
                <h2 id="services-heading">What we <em>do.</em></h2>
                <p className="content-lead">Need a new site, an online checkout or a simpler way to manage bookings? Explore the services behind each build.</p>
                <Link className="text-link" href="/services" prefetch={false}>View all {servicePages.length} services <ArrowIcon /></Link>
                <div className="folio-offer">
                  <div>
                    <p>Scope and pricing</p>
                    <p>Starter websites for small businesses from {STARTER_PRICE}, with tailored solutions for custom websites, e-commerce and advanced business systems.</p>
                  </div>
                  <div className="folio-offer-links">
                    <Link className="text-link" href="/guides/website-cost-australia#starter-websites" prefetch={false}>Pricing guide <ArrowIcon /></Link>
                    <Link className="text-link" href="/services/small-business-website-design" prefetch={false}>Small business websites <ArrowIcon /></Link>
                  </div>
                </div>
              </header>
              <div className="folio-services-ledger">
                <ol className="folio-disciplines" aria-label="Service disciplines">
                  {serviceDisciplines.map((discipline, index) => (
                    <li key={discipline.name}>
                      <HomeServiceGroup title={discipline.name} description={discipline.description} initiallyOpen={index === 0} index={index + 1}>
                        {discipline.services.map(slug => {
                          const service = findService(slug);
                          if (!service) throw new Error(`Unknown homepage service: ${slug}`);
                          return (
                            <li key={slug}>
                              <Link href={`/services/${slug}`} prefetch={false}>
                                <span className="folio-index" aria-hidden="true">{serviceIndexNumber(slug)}</span>
                                {service.title}
                                <ArrowIcon direction="right" />
                              </Link>
                            </li>
                          );
                        })}
                      </HomeServiceGroup>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>

          <ProcessSection />
          <HomeStudioFeature />
          <StudioAbout id="about" showStudioLink eyebrow={<SectionEyebrow section="about" />} />
          <SocialProof />
          <EnquirySection id="contact" showIndex={false} showNextSteps before={<SectionEyebrow section="contact" />}><ContactForm simplified /></EnquirySection>
        </main>
      </PageTransition>
      <SiteFooter currentYear={currentYear} home />
    </div>
  );
}
