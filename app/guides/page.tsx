import { currentSydneyYear } from "../current-year";
import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "../components/motion/PageTransition";
import { ArrowIcon } from "../icons";
import { guidePages, landingPath } from "../services/landing-data";
import { SiteHeader } from "../site-chrome";
import { SiteFooter } from "../site-footer";
import { siteConfig } from "../site-config";

const description =
  "Practical website pricing, design, e-commerce and technical SEO guides for Australian small businesses, written by AB Web Studio in Sydney.";

export const metadata: Metadata = {
  title: "Website & Digital Guides",
  description,
  alternates: { canonical: "/guides" },
  openGraph: {
    title: `Website & Digital Guides | ${siteConfig.name}`,
    description,
    url: "/guides",
    siteName: siteConfig.name,
    type: "website",
    locale: "en_AU",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${siteConfig.name} guides` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Website & Digital Guides | ${siteConfig.name}`,
    description,
    images: ["/opengraph-image"],
  },
};

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": `${siteConfig.url}/guides#webpage`,
      name: "Website & Digital Guides",
      description,
      url: `${siteConfig.url}/guides`,
      inLanguage: "en-AU",
      isPartOf: { "@id": `${siteConfig.url}/#website` },
      publisher: { "@id": `${siteConfig.url}/#organization` },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: guidePages.map((guide, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: guide.h1,
          url: `${siteConfig.url}${landingPath(guide)}`,
        })),
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "Guides", item: `${siteConfig.url}/guides` },
      ],
    },
  ],
};

export default function GuidesPage() {
  return (
    <>
      <SiteHeader />
      <PageTransition>
        <main className="band-white legal-page guides-page" id="main-content">
          <div className="container content-shell">
            <nav className="content-breadcrumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Guides</span>
            </nav>

            <header className="legal-hero folio-heading folio-arrival">
              <p className="eyebrow folio-chapter">Resources / Australia</p>
              <h1>Website &amp; Digital <em>Guides.</em></h1>
              <p className="content-lead">
                Straightforward guides on website costs, scope and technical foundations for Australian business owners.
              </p>
            </header>

            <section className="related-services" aria-labelledby="guides-list-heading">
              <div className="service-section-heading">
                <p className="eyebrow">Published guides</p>
                <h2 id="guides-list-heading">Read before you scope a project</h2>
              </div>
              <div>
                {guidePages.map((guide) => (
                  <Link href={landingPath(guide)} key={guide.slug}>
                    <span>{guide.h1}</span>
                    <ArrowIcon />
                  </Link>
                ))}
              </div>
            </section>

            <section className="service-cta" aria-labelledby="guides-cta-heading">
              <p className="eyebrow">Need a quote?</p>
              <h2 id="guides-cta-heading">Bring us <em>your brief.</em></h2>
              <p>Tell us what your business needs the website or system to do and we will reply with a practical next step.</p>
              <div className="content-actions">
                <Link className="button button-primary" href="/contact#project-enquiry">Start a project <ArrowIcon /></Link>
                <Link className="button button-ghost" href="/services">Explore services</Link>
              </div>
            </section>
          </div>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
          />
        </main>
      </PageTransition>
      <SiteFooter currentYear={currentSydneyYear()} />
    </>
  );
}
