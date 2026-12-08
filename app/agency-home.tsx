import Link from "next/link";
import { ContactForm } from "./components/ContactForm";
import { HomeServiceGroup } from "./components/HomeServiceGroup";
import { HomeStudioFeature } from "./components/HomeStudioFeature";
import { PortfolioSection } from "./components/PortfolioSection";
import { ProcessSection } from "./components/ProcessSection";
import { SectionEyebrow } from "./components/SectionEyebrow";
import { TickerToggle } from "./components/cinematic/TickerToggle";
import { HarbourPlate } from "./components/folio/HarbourPlate";
import { BrandIntro } from "./components/intro/BrandIntro";
import { PageTransition } from "./components/motion/PageTransition";
import { EnquirySection } from "./components/studio/EnquirySection";
import { StudioAbout } from "./components/studio/StudioAbout";
import { ArrowIcon, Glyph } from "./icons";
import { ArrowDown } from "lucide-react";
import { STARTER_PRICE } from "./pricing";
import { findService, serviceDisciplines } from "./services/service-data";
import { SiteHeader } from "./site-chrome";
import { SiteFooter } from "./site-footer";

const bandWords = ["Websites", "Online stores", "Business systems", "Made in Sydney"] as const;

export default function AgencyHome({ currentYear }: { currentYear: number }) {
  return (
    <>
      <SiteHeader />
      <PageTransition>
        <main id="main-content" className="folio-home">
          <section className="folio-hero folio-grain" aria-labelledby="hero-heading">
            <div className="container">
              <div className="folio-hero-stage folio-grid">
                <figure className="folio-hero-art">
                  <HarbourPlate />
                  <BrandIntro />
                  <figcaption><span aria-hidden="true">FIG. 01</span> Sydney Harbour, NSW</figcaption>
                </figure>
                <div className="folio-hero-copy folio-arrival">
                  <p className="eyebrow folio-chapter">Independent web studio <span className="hero-location">/ Sydney</span></p>
                  <h1 id="hero-heading">Designed to <em>be remembered.</em></h1>
                  <p className="content-lead">Website design and development in Sydney. We build websites, online stores and business systems for Australian businesses.</p>
                  <p className="folio-hero-offer">Professional websites from {STARTER_PRICE}</p>
                  <div className="content-actions folio-hero-actions">
                    <a className="button button-primary" href="#contact" data-magnetic>Start a project <ArrowIcon /></a>
                    <a className="text-link" href="#work">Explore our work <ArrowIcon direction="down-right" /></a>
                  </div>
                </div>
              </div>
              <div className="folio-hero-foot">
                <a className="folio-label" href="#work"><Glyph icon={ArrowDown} /> Scroll to explore</a>
                <span className="folio-label">Design &amp; development <span aria-hidden="true">&nbsp;/&nbsp;</span> Australia-wide</span>
              </div>
            </div>
          </section>

          <section className="folio-ticker" aria-label="Studio capabilities">
            <noscript><style>{`
              .folio-ticker-inner { display: block; padding-block: 10px; }
              .folio-ticker-control, .folio-ticker-group[aria-hidden="true"] { display: none; }
              .folio-ticker-window { mask-image: none; }
              .folio-ticker-track { display: block; width: auto; min-width: 0; }
              .folio-ticker-group { flex-wrap: wrap; row-gap: 10px; }
              .folio-ticker-group li { padding-inline: 10px; }
            `}</style></noscript>
            <div className="container folio-ticker-inner">
              <TickerToggle className="folio-ticker-control" />
              <div className="folio-ticker-window">
                <div id="services-ticker-track" className="folio-ticker-track">
                  {[0, 1].map(copy => (
                    <ul className="folio-ticker-group" role="list" key={copy} aria-hidden={copy === 1 || undefined}>
                      {bandWords.map(word => <li key={word}>{word}</li>)}
                    </ul>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <PortfolioSection />
          <HomeStudioFeature />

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
          <StudioAbout id="about" showStudioLink eyebrow={<SectionEyebrow section="about" />} />
          <EnquirySection id="contact" showIndex={false} showNextSteps before={<SectionEyebrow section="contact" />}><ContactForm simplified /></EnquirySection>
        </main>
      </PageTransition>
      <SiteFooter currentYear={currentYear} home />
    </>
  );
}
