import { currentSydneyYear } from "../current-year";
import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "../components/ContactForm";
import { EnquirySection } from "../components/studio/EnquirySection";
import { PageTransition } from "../components/motion/PageTransition";
import { SiteHeader } from "../site-chrome";
import { SiteFooter } from "../site-footer";
import { siteConfig } from "../site-config";

const description =
  "Start a project with AB Web Studio. Tell us what you are building and where you want the business to go — we will come back with a practical next step.";

const title = "Start Your Website or Software Project | AB Web Studio Sydney";

export const metadata: Metadata = {
  // Already carries the brand, so it bypasses the layout title template.
  title: { absolute: title },
  description,
  alternates: { canonical: "/contact" },
  openGraph: {
    title,
    description,
    url: "/contact",
    siteName: siteConfig.name,
    type: "website",
    locale: "en_AU",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `Start a project with ${siteConfig.name}` }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ContactPage",
      name: "Start a project",
      description,
      "@id": `${siteConfig.url}/contact#webpage`,
      url: `${siteConfig.url}/contact`,
      isPartOf: { "@id": `${siteConfig.url}/#website` },
      about: { "@id": `${siteConfig.url}/#organization` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "Contact", item: `${siteConfig.url}/contact` },
      ],
    },
  ],
};

const nextSteps = [
  ["01", "Your brief", "Share the goals and what you already have. An existing site, a brief or an idea is enough."],
  ["02", "Our recommendation", "We’ll read your enquiry and suggest where to start."],
  ["03", "Scope in writing", "If we’re a fit, we’ll set out the deliverables and costs before work begins."],
] as const;

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <PageTransition>
      <main className="content-page studio-page studio-page--contact" id="main-content">
        <EnquirySection
          id="contact"
          index="01"
          headingAs="h1"
          before={(
            <nav className="studio-crumbs studio-crumbs--inline" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Contact</span>
            </nav>
          )}
        >
          <ContactForm titleAs="h2" />
        </EnquirySection>

        <section className="gr-contact-next paper folio-section" data-scene="process" aria-labelledby="next-steps-heading">
          <div className="container">
            <p className="eyebrow folio-chapter">After your enquiry</p>
            <h2 id="next-steps-heading">What happens <em>next.</em></h2>
            <ol className="folio-rows" role="list">
              {nextSteps.map(([number, title, copy]) => (
                <li key={number}>
                  <span className="folio-index" aria-hidden="true">{number}</span>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      </main>
      </PageTransition>
      <SiteFooter currentYear={currentSydneyYear()} home />
    </>
  );
}
