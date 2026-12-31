import { currentSydneyYear } from "../current-year";
import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "../components/motion/PageTransition";
import { ProjectArtwork } from "../project-artwork";
import { findProject, projects } from "../project-data";
import { ServiceIndex, type ServiceIndexItem } from "../components/ServiceIndex";
import { SiteHeader } from "../site-chrome";
import { SiteFooter } from "../site-footer";
import { AUTOMATION_SERVICE_SLUG, serviceDisciplineFor, servicePages } from "./service-data";
import { AutomationWorkflow } from "../components/AutomationWorkflow";
import { allLandingPages, landingPath } from "./landing-data";
import { LinkList } from "./service-sections";
import { siteConfig } from "../site-config";
import { ArrowIcon } from "../icons";

export const metadata: Metadata = {
  title: "Web Design, E-commerce & SEO Services",
  description:
    "Sydney web design, e-commerce, custom software, SEO and website care for Australian businesses. Explore practical digital services from AB Web Studio.",
  alternates: { canonical: "/services" },
  openGraph: {
    title: `Web Design, E-commerce & SEO Services | ${siteConfig.name}`,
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
    title: `Web Design, E-commerce & SEO Services | ${siteConfig.name}`,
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
    discipline: serviceDisciplineFor(service.slug)?.name ?? "",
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
      <main className="content-page service-page gr-svc-page band-white" id="main-content" data-scene="services">
        <div className="container">
          <nav className="content-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Services</span>
          </nav>

          <header className="service-hero gr-svc-hero">
            <div className="service-hero-copy folio-arrival">
              <p className="eyebrow folio-chapter">The practice</p>
              <h1>Web design, <span>e-commerce</span><br />&amp; <em>digital services.</em></h1>
              <p className="content-lead">
                Websites, online stores and custom software. Built around how your business works and what your customers need.
              </p>
              <div className="content-actions">
                <Link className="button button-primary" href="/contact#project-enquiry">Get a free quote <ArrowIcon /></Link>
                <Link className="text-link" href="/guides/website-cost-australia">Explore pricing <ArrowIcon /></Link>
              </div>
              <a className="text-link services-automation-jump" href="#ai-automation">See an example automation workflow <ArrowIcon direction="right" /></a>
            </div>
            {/* Decorative detail crop of the lead portfolio project. */}
            <figure className="service-hero-visual cinema-service-cover">
              <div className="service-hero-visual-frame">
                <ProjectArtwork project={projects[0]} priority sizes="(max-width: 860px) 90vw, 52vw" />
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
              <p className="eyebrow folio-chapter"><span><span aria-hidden="true">{"01 / "}</span>Capabilities</span></p>
              <h2 id="services-index-heading" className="gr-display-l">The service <em>index.</em></h2>
              <div className="gr-section-head-aside">
                <p>Explore the scope and project experience behind each service. Deliverables and costs are agreed in writing.</p>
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

        <section className="gr-svc-process" data-scene="process" aria-labelledby="services-process-heading">
          <div className="container">
            <div className="gr-section-head">
              <p className="eyebrow folio-chapter"><span><span aria-hidden="true">{"02 / "}</span>Process</span></p>
              <h2 id="services-process-heading" className="gr-display-l">From brief <em>to build.</em></h2>
              <div className="gr-section-head-aside">
                <p>A collaborative process, with decisions and progress visible along the way.</p>
              </div>
            </div>
            <ol className="gr-steps folio-rows" role="list">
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

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      </main>
      </PageTransition>
      <SiteFooter currentYear={currentSydneyYear()} />
    </>
  );
}
