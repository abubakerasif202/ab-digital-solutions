import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "../components/motion/PageTransition";
import { ProjectArtwork } from "../project-artwork";
import { findProject, projects } from "../project-data";
import { ServiceIndex, type ServiceIndexItem } from "../components/ServiceIndex";
import { SiteHeader } from "../site-chrome";
import { SiteFooter } from "../site-footer";
import { AUTOMATION_SERVICE_SLUG, servicePages } from "./service-data";
import { AutomationWorkflow } from "../components/AutomationWorkflow";
import { allLandingPages, landingPath } from "./landing-data";
import { LinkList } from "./service-sections";
import { siteConfig } from "../site-config";
import { ArrowIcon } from "../icons";

export const metadata: Metadata = {
  title: "Digital Services",
  description:
    "Sydney web design, e-commerce, custom software, SEO and website care for Australian businesses. Explore practical digital services from AB Web Studio.",
  alternates: { canonical: "/services" },
  openGraph: {
    title: `Digital Services | ${siteConfig.name}`,
    description:
      "Web design, e-commerce development, SEO, branding, digital marketing and website care for Australian businesses.",
    url: "/services",
    siteName: siteConfig.name,
    type: "website",
    locale: "en_AU",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: `${siteConfig.name} digital services`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Digital Services | ${siteConfig.name}`,
    description:
      "Web design, e-commerce development, SEO, branding, digital marketing and website care for Australian businesses.",
    images: ["/opengraph-image"],
  },
};

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      name: "Digital Services",
      description:
        "Web design, e-commerce development, SEO, branding, digital marketing and website care for Australian businesses.",
      url: `${siteConfig.url}/services`,
      publisher: { "@id": `${siteConfig.url}/#organization` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "Services", item: `${siteConfig.url}/services` },
      ],
    },
  ],
};

const serviceItems: ServiceIndexItem[] = servicePages.map((service) => {
  const project = findProject(service.featuredProject);
  if (!project) throw new Error(`services: unknown featured project "${service.featuredProject}"`);
  return {
    slug: service.slug,
    title: service.title,
    summary: service.summary,
    intro: service.intro,
    benefits: service.benefits,
    project,
  };
});

const processSteps = [
  ["01", "Discover", "We clarify your audience, offer, goals and the actions your website needs to drive."],
  ["02", "Design", "We map the content, page structure and customer journey before visual design begins."],
  ["03", "Build", "We create, refine and develop the experience responsively, with clear review points."],
  ["04", "Launch", "We complete launch checks, publish with confidence and stay available as you grow."],
] as const;

export default function ServicesPage() {
  return (
    <>
      <SiteHeader />
      <PageTransition>
      <main className="content-page service-page gr-svc-page cinema-interior cinema-services" id="main-content">
        <div className="container">
          <nav className="content-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Services</span>
          </nav>

          <header className="service-hero gr-svc-hero">
            <div className="service-hero-copy">
              <p className="eyebrow cinema-chapter-label">01 / Capabilities <span>Sydney · Australia-wide</span></p>
              <h1>Websites to business systems. <span className="accent-serif">Built with purpose.</span></h1>
              <p className="content-lead">
                Websites, online stores and custom software for Australian businesses. Bring us a new
                project, an existing site to improve or a workflow that needs a better system.
              </p>
              <div className="content-actions">
                <Link className="button button-primary" href="/contact" data-magnetic>Start a Project <ArrowIcon /></Link>
                <Link className="button button-ghost" href="/work" data-magnetic>View Our Work</Link>
              </div>
              <a className="text-link services-automation-jump" href="#ai-automation">AI Automation &amp; Business Systems: see an example workflow <ArrowIcon direction="right" /></a>
            </div>
            {/* Decorative detail crop of the lead portfolio project. */}
            <figure className="service-hero-visual cinema-service-cover">
              <div className="service-hero-visual-frame">
                <ProjectArtwork project={projects[0]} priority sizes="(max-width: 720px) 92vw, 1280px" />
              </div>
              <figcaption>
                <span>Design in practice / 01</span>
                {projects[0].name}
              </figcaption>
            </figure>
          </header>
        </div>

        <section className="gr-svc-section" aria-labelledby="services-index-heading">
          <div className="container">
            <div className="gr-section-head">
              <p className="eyebrow section-index"><span className="section-index-num">01</span><span className="micro-rule" aria-hidden="true" />Capabilities</p>
              <h2 id="services-index-heading" className="gr-display-l">Explore each <span className="accent-serif">service.</span></h2>
              <div className="gr-section-head-aside">
                <p>Explore the approach, scope and relevant project experience behind each service. We agree deliverables and costs in a written proposal.</p>
              </div>
            </div>
            <ServiceIndex items={serviceItems} />
          </div>
        </section>

        <div className="container">
          <LinkList
            id="specialist-pages-heading"
            eyebrow="By industry, area and budget"
            heading="Websites for your business"
            links={allLandingPages.map((page) => ({ href: landingPath(page), label: page.h1 }))}
          />
        </div>

        <section id="ai-automation" className="container studio-systems-proof services-automation" aria-labelledby="systems-proof-heading">
          <div><p className="eyebrow">Beyond the website</p><h2 id="systems-proof-heading">AI Automation &amp; Business Systems</h2><p>Automation and business systems begin with the workflow. The 247 Inventory System brings stock, purchasing, sales and invoicing into a role-protected interface, and the same kind of records can drive automated steps that your team still reviews.</p><Link className="text-link" href={`/services/${AUTOMATION_SERVICE_SLUG}`}>Explore AI automation and business systems <ArrowIcon /></Link></div>
          <Link className="studio-system-image" href="/work/247-inventory-system"><span className="studio-system-media"><ProjectArtwork project={findProject("247-inventory-system")!} sizes="(max-width: 900px) 92vw, 600px" /></span><span>Public staff-access screen · View case study <ArrowIcon /></span></Link>
          <div className="services-automation-workflow"><AutomationWorkflow headingId="automation-workflow-heading" headingAs="h3" showServiceLink /></div>
        </section>

        <section className="gr-svc-process cinema-paper" aria-labelledby="services-process-heading">
          <div className="container">
            <div className="gr-section-head">
              <p className="eyebrow section-index"><span className="section-index-num">02</span><span className="micro-rule" aria-hidden="true" />How every engagement runs</p>
              <h2 id="services-process-heading" className="gr-display-l">A clear path from ambition to <span className="accent-serif">launch.</span></h2>
              <div className="gr-section-head-aside">
                <p>No black box. No unnecessary technical fog. Just collaborative decisions, visible progress and a dependable finish.</p>
              </div>
            </div>
            <ol className="gr-steps">
              {processSteps.map(([number, title, description]) => (
                <li key={number} data-reveal>
                  <span className="gr-steps-num" aria-hidden="true">{number}</span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <aside className="gr-final-cta" aria-labelledby="services-cta-heading">
          <div className="container gr-final-cta-inner" data-reveal>
            <p className="eyebrow">Ready when you are</p>
            <h2 id="services-cta-heading">Not sure which service fits? <span className="accent-serif">Start with a conversation.</span></h2>
            <p className="content-lead">Tell us what you are working toward. We will respond with a practical recommendation and a clear next step.</p>
            <div className="content-actions">
              <Link className="button button-primary" href="/contact" data-magnetic>Start a Project <ArrowIcon /></Link>
              <a className="button button-ghost" href={`tel:${siteConfig.phoneInternational}`}>Call {siteConfig.phoneDisplay}</a>
            </div>
          </div>
        </aside>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      </main>
      </PageTransition>
      <SiteFooter currentYear={new Date().getUTCFullYear()} />
    </>
  );
}
