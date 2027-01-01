import type { CSSProperties } from "react";
import { HarbourBackdrop } from "./components/home/HarbourBackdrop";
import { ServiceAccordion } from "./components/home/ServiceAccordion";
import { StudioWorkspace } from "./components/home/StudioWorkspace";
import { getDeviceShots } from "./work/device-shots";
import Link from "next/link";
import { MapPin, Star } from "lucide-react";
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
import { freshStopLive } from "./components/home/fresh-stop-live";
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
  ...(project.slug === "fresh-stop" ? freshStopLive : {}),
}));

const heroHeadline = "Websites built to generate more enquiries.";
const headlineLead = heroHeadline.slice(0, heroHeadline.indexOf("more"));
const headlineAccent = heroHeadline.slice(heroHeadline.indexOf("more"));



export default function AgencyHome({ currentYear, fontClassName = "" }: { currentYear: number; fontClassName?: string }) {
  const rating = socialProofData.googleRating;

  return (
    <div className={`site-home${fontClassName ? ` ${fontClassName}` : ""}`}>
      <link rel="preload" as="image" href="/cinematic/sydney-plate-harbour-mobile.webp" media="(max-width: 960px)" fetchPriority="high" />
      <link rel="preload" as="image" href="/cinematic/sydney-plate-harbour.webp" media="(min-width: 961px)" fetchPriority="high" />
      <SiteHeader />
      <PageTransition>
        <main id="main-content" className="folio-home">
          {/* 1. Hero and primary enquiry CTA */}
          <div className="folio-hero home-hero phase-five" data-scene="hero" data-in-view="true">
            <HarbourBackdrop />
            <div className="container home-hero-grid">
              <section className="harbour-scene" aria-labelledby="hero-heading">
                <div className="folio-hero-copy home-hero-intro">
                  <p className="hero-place"><MapPin size={18} aria-hidden="true" /> Sydney, Australia</p>
                  <h1 id="hero-heading">{headlineLead} <em>{headlineAccent}</em></h1>
                  <p className="content-lead">
                    I design and build custom websites, online stores and business software for Australian businesses.
                  </p>
                  <div className="content-actions folio-hero-actions">
                    <Link prefetch={false} className="button button-primary" href="#project-enquiry">
                      <span>Get a free quote <ArrowIcon /></span>
                    </Link>
                    <a className="text-link" href="#work">
                      View work <ArrowIcon direction="down" />
                    </a>
                  </div>
                  <ul className="home-hero-meta" aria-label="Key details">
                    <li><Link href="#pricing">Starter websites from {STARTER_PRICE}</Link></li>
                    <li><Link href="/studio" prefetch={false}>Enter Virtual Studio</Link></li>
                  </ul>
                </div>
              </section>
              <div className="folio-hero-art">
                <HeroProjectStage items={heroProjects} />
              </div>
            </div>
          </div>

          <section className="film-trust" aria-label="Why work with AB Web Studio">
            <ul className="container" role="list">
              {rating && (
                <li>
                  <Link href="#testimonials">
                    <span className="film-stars" aria-hidden="true">
                      {[0, 1, 2, 3, 4].map((index) => (
                        <Star key={index} size={18} fill="currentColor" strokeWidth={0} style={{ "--star": index } as CSSProperties} />
                      ))}
                    </span>
                    {rating.ratingValue.toFixed(1)} from {rating.reviewCount} Google reviews
                  </Link>
                </li>
              )}
              <li>{projects.length} client projects</li>
              <li>Fixed-price quotes</li>
              <li>Work directly with your developer</li>
            </ul>
          </section>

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
            </div>
          </section>

          {/* 3. Featured client projects */}
          <PortfolioSection />

          {/* 4. Services */}
          <section id="services" data-scene="services" className="home-services band-alt folio-section" aria-labelledby="services-heading">
            <div className="container film-services">
              <header className="folio-heading">
                <SectionEyebrow section="services" />
                <h2 id="services-heading" data-animate="heading">What I build</h2>
                <p className="content-lead">Clear, practical services designed to bring in calls, quote requests, online orders and smoother day-to-day operations.</p>
                <Link className="text-link" href="/services" prefetch={false}>
                  View all {servicePages.length} services <ArrowIcon />
                </Link>
              </header>
              <ServiceAccordion />
            </div>
          </section>

          {/* 5. Meet the developer */}
          <StudioAbout id="about" showStudioLink eyebrow={<SectionEyebrow section="about" />} art={<StudioWorkspace />} />

          {/* 6. Transparent pricing */}
          <HomePricingSection />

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
            heading={<>Let’s talk about <em>your project.</em></>}
            before={<SectionEyebrow section="contact" />}
          >
            <ContactForm />
          </EnquirySection>
        </main>
      </PageTransition>
      <SiteFooter currentYear={currentYear} home />
    </div>
  );
}
