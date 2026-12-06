import Link from "next/link";
import { ContactForm } from "./components/ContactForm";
import { findService, serviceDisciplines } from "./services/service-data";
import { SiteHeader } from "./site-chrome";
import { SiteFooter } from "./site-footer";
import { ArrowIcon } from "./icons";
import { PortfolioSection } from "./components/PortfolioSection";
import { StudioAbout } from "./components/studio/StudioAbout";
import { HomeStudioFeature } from "./components/HomeStudioFeature";
import { ProcessSection } from "./components/ProcessSection";
import { EnquirySection } from "./components/studio/EnquirySection";
import { HeroWorkWall } from "./components/cinematic/HeroWorkWall";
import "./components/cinematic/work-wall.css";
import { STARTER_PRICE } from "./pricing";
import { projects, type Project } from "./project-data";
import { siteConfig } from "./site-config";
import { SectionEyebrow } from "./components/SectionEyebrow";
import { HomeServiceGroup } from "./components/HomeServiceGroup";
import { TickerToggle } from "./components/cinematic/TickerToggle";

// One concrete, verified example beside the hero CTA (see the MRK case study's key features).
const leadProject: Project = (() => {
  const project = projects.find(item => item.slug === "mrk-removals-adelaide");
  if (!project) throw new Error("Unknown hero example project: mrk-removals-adelaide");
  return project;
})();

const bandWords = ["Websites", "Online stores", "Business systems", "Made in Sydney"] as const;

export default function AgencyHome({ currentYear }: { currentYear: number }) {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="cinematic-home cinema-page ruby-page">
        <section className="cinema-hero ruby-hero work-first-hero home-hero" aria-labelledby="hero-heading">
          <HeroWorkWall />
          <div className="ruby-hero-shade" aria-hidden="true" />
          <div className="ruby-hero-light" aria-hidden="true" />
          <div className="cinema-shell ruby-hero-topline">
            <p className="cinema-label"><span className="ruby-signal" />Independent web studio</p>
            <p className="cinema-label">{siteConfig.location}</p>
          </div>
          <div className="cinema-shell ruby-hero-composition">
            <h1 id="hero-heading" className="ruby-title">
              <span className="ruby-title-row">Website design</span>{" "}
              <span className="ruby-title-row">&amp; development</span>{" "}
              <span className="ruby-title-row ruby-title-row--signature"><em>in Sydney.</em></span>
            </h1>
            <div className="ruby-hero-actionline">
              <p>From Sydney, we build websites, online stores, AI automation and digital solutions for businesses across Australia.</p>
              <p className="hero-starting-price">Professional websites from {STARTER_PRICE}</p>
              <p className="hero-price-scope">Starter websites for small businesses, with tailored solutions for custom websites, e-commerce and advanced business systems.</p>
              <div className="ruby-hero-actions">
                <a className="ruby-project-cta" href="#contact"><span>Start Your Project</span><ArrowIcon /></a>
                <a className="ruby-ghost-cta" href="#work"><span>Explore Our Work</span><ArrowIcon direction="right" /></a>
              </div>
              <p className="hero-founder-line">Led by founder and lead developer <a href="#about">Abubakar Asif</a>, based in Sydney.</p>
            </div>
          </div>
          <div className="cinema-shell ruby-hero-bottomline">
            <div className="ruby-proof">
              <Link href="/work" prefetch={false} className="ruby-proof-index"><strong>{projects.length}</strong><span>Case studies</span></Link>
              <p className="ruby-proof-example">
                For example: <Link href={`/work/${leadProject.slug}`} prefetch={false}>{leadProject.titleName ?? leadProject.name}</Link>, quote requests and one-tap calls from the first screen.
              </p>
            </div>
          </div>
        </section>

        <section className="ruby-service-ticker" aria-label="Studio capabilities">
          <TickerToggle />
          <div className="ruby-service-ticker-viewport">
            <div id="services-ticker-track" className="ruby-service-ticker-track">
              {[0, 1].map(copy => (
                <ul className="ruby-service-ticker-group" role="list" key={copy} aria-hidden={copy === 1 || undefined}>
                  {bandWords.map(word => <li key={word}>{word}</li>)}
                </ul>
              ))}
            </div>
          </div>
        </section>

        <PortfolioSection />

        <section id="services" className="ruby-services" aria-labelledby="services-heading">
          <div className="cinema-shell">
            <header className="ruby-section-header">
              <SectionEyebrow section="services" />
              <h2 id="services-heading">Services</h2>
            </header>
            <ol className="ruby-disciplines" aria-label="Service pillars">
              {serviceDisciplines.map((discipline, index) => (
                <li key={discipline.name}>
                  <HomeServiceGroup title={discipline.name} description={discipline.description} initiallyOpen={index === 0}>
                      {discipline.services.map(slug => {
                        const service = findService(slug);
                        if (!service) throw new Error(`Unknown homepage service slug: ${slug}`);
                        return (
                          <li key={service.slug}>
                            <Link className="ruby-service-row" href={`/services/${service.slug}`} prefetch={false}>
                              <span>{service.title}</span><span className="ruby-service-enquire">Details <ArrowIcon direction="right" /></span>
                            </Link>
                          </li>
                        );
                      })}
                  </HomeServiceGroup>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <ProcessSection />
        <StudioAbout id="about" showStudioLink eyebrow={<SectionEyebrow section="about" />} />
        <HomeStudioFeature />

        <div className="ruby-contact">
          <EnquirySection id="contact" showIndex={false} showNextSteps before={<SectionEyebrow section="contact" />}><ContactForm simplified /></EnquirySection>
        </div>
      </main>
      <SiteFooter currentYear={currentYear} home />
    </>
  );
}
