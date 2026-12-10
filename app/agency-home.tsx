import Link from "next/link";
import { ContactForm } from "./components/ContactForm";
import { HomeServiceGroup } from "./components/HomeServiceGroup";
import { HomeStudioFeature } from "./components/HomeStudioFeature";
import { PortfolioSection } from "./components/PortfolioSection";
import { ProcessSection } from "./components/ProcessSection";
import { SectionEyebrow } from "./components/SectionEyebrow";
import { TickerToggle } from "./components/cinematic/TickerToggle";
import { BuildLog } from "./components/home/BuildLog";
import { HeroCurrents } from "./components/home/HeroCurrents";
import { HeroProjectStage } from "./components/home/HeroProjectStage";
import { ScopeEstimator } from "./components/home/ScopeEstimator";
import { PageTransition } from "./components/motion/PageTransition";
import { EnquirySection } from "./components/studio/EnquirySection";
import { StudioAbout } from "./components/studio/StudioAbout";
import { ArrowIcon } from "./icons";
import { STARTER_PRICE } from "./pricing";
import { projects } from "./project-data";
import { heroProjects } from "./components/home/project-scenes";
import { findService, serviceDisciplines } from "./services/service-data";
import { SiteHeader } from "./site-chrome";
import { SiteFooter } from "./site-footer";

// The ticker names real clients from the portfolio registry, in registry order.
const clientNames = projects.map((project) => project.name);

export default function AgencyHome({ currentYear, fontClassName = "" }: { currentYear: number; fontClassName?: string }) {
  return (
    <div className={`gilt-home${fontClassName ? ` ${fontClassName}` : ""}`}>
      <SiteHeader />
      <PageTransition>
        <main id="main-content" className="folio-home">
          <section className="folio-hero gilt-hero hero-console folio-grain" aria-labelledby="hero-heading">
            <div className="hero-console-backdrop" aria-hidden="true">
              <span className="hero-console-grid-lines" />
              {/* eslint-disable-next-line @next/next/no-img-element -- a decorative static SVG; the optimiser cannot improve it. */}
              <img className="hero-console-map" src="/hero/sydney-waterways.svg" alt="" width={700} height={799} decoding="async" />
              <HeroCurrents />
            </div>
            <div className="container gilt-hero-grid hero-console-layout">
              <div className="folio-hero-copy gilt-hero-intro hero-console-copy folio-arrival">
                <p className="hero-console-chip">Sydney digital studio <span aria-hidden="true">·</span> Next.js <span aria-hidden="true">·</span> WebGL <span aria-hidden="true">·</span> AI systems</p>
                <h1 id="hero-heading">Fast, custom websites engineered for Australian leaders.</h1>
                <p className="content-lead">Bespoke websites, online stores and AI-powered business systems. Designed and built in Sydney for Australian businesses.</p>
                <div className="content-actions folio-hero-actions">
                  <a className="button button-primary" href="#contact" data-magnetic>Start your project <ArrowIcon /></a>
                  <a className="button button-ghost" href="#work">Explore case studies <ArrowIcon direction="down-right" /></a>
                </div>
                <Link className="folio-hero-offer" href="/guides/website-cost-australia#starter-websites" prefetch={false}>
                  Websites from {STARTER_PRICE}<ArrowIcon />
                </Link>
                <BuildLog />
              </div>
              <div className="folio-hero-art gilt-hero-stage hero-console-stage">
                <HeroProjectStage items={heroProjects} />
                <ScopeEstimator />
              </div>
            </div>
            <p className="hero-console-credit">Map data © <a href="https://www.openstreetmap.org/copyright" rel="noopener noreferrer" target="_blank">OpenStreetMap contributors</a></p>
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
                      {clientNames.map(name => <li key={name}>{name}</li>)}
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
                <h2 id="services-heading">The <em>practice.</em></h2>
                <p className="content-lead">From the first impression to the software behind it. Design and development, considered together.</p>
                <Link className="text-link" href="/services" prefetch={false}>View all services <ArrowIcon /></Link>
              </header>
              <div className="folio-services-ledger">
                <ol className="folio-disciplines" aria-label="Service disciplines">
                  {serviceDisciplines.map((discipline, index) => (
                    <li key={discipline.name}>
                      <HomeServiceGroup title={discipline.name} description={discipline.description} initiallyOpen={index === 0} index={index + 1}>
                        {discipline.services.map(slug => {
                          const service = findService(slug);
                          if (!service) throw new Error(`Unknown homepage service: ${slug}`);
                          return <li key={slug}><Link href={`/services/${slug}`} prefetch={false}>{service.title}<ArrowIcon direction="right" /></Link></li>;
                        })}
                      </HomeServiceGroup>
                    </li>
                  ))}
                </ol>
                <div className="folio-offer">
                  <div><p>Scope and pricing</p><p>Starter websites for small businesses, with tailored solutions for custom websites, e-commerce and advanced business systems.</p></div>
                  <Link className="text-link" href="/guides/website-cost-australia" prefetch={false}>Pricing guide <ArrowIcon /></Link>
                </div>
              </div>
            </div>
          </section>

          <ProcessSection />
          <HomeStudioFeature />
          <StudioAbout id="about" showStudioLink eyebrow={<SectionEyebrow section="about" />} />
          <EnquirySection id="contact" showIndex={false} showNextSteps before={<SectionEyebrow section="contact" />}><ContactForm simplified /></EnquirySection>
        </main>
      </PageTransition>
      <SiteFooter currentYear={currentYear} home />
    </div>
  );
}
