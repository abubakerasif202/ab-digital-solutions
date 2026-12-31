import { currentSydneyYear } from "../current-year";
import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "../components/motion/PageTransition";
import { WorkIndexBody } from "../components/WorkIndexBody";
import { ArrowIcon } from "../icons";
import { SiteHeader } from "../site-chrome";
import { SiteFooter } from "../site-footer";
import { siteConfig } from "../site-config";

export const metadata: Metadata = {
  title: "Web Design Portfolio & Case Studies",
  description:
    "Explore websites and custom business systems built for Australian grocery, mobility, logistics, construction and local service businesses.",
  alternates: { canonical: "/work" },
  openGraph: {
    title: `Web Design Portfolio & Case Studies | ${siteConfig.name}`,
    description:
      "Explore selected websites and custom software engineered by AB Web Studio for Australian businesses.",
    url: "/work",
    siteName: siteConfig.name,
    type: "website",
    locale: "en_AU",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "AB Web Studio client portfolio and case studies",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Web Design Portfolio & Case Studies | ${siteConfig.name}`,
    description:
      "Explore selected websites and custom software engineered by AB Web Studio for Australian businesses.",
    images: ["/opengraph-image"],
  },
};

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      name: "Our Work & Case Studies",
      description:
        "Selected websites, hosted showcases and business software by AB Web Studio.",
      url: `${siteConfig.url}/work`,
      publisher: { "@id": `${siteConfig.url}/#organization` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "Work", item: `${siteConfig.url}/work` },
      ],
    },
  ],
};

export default function WorkPage() {
  const currentYear = currentSydneyYear();

  return (
    <>
      <SiteHeader />
      <PageTransition>
      <main className="work-index-page band-white" id="main-content" data-scene="work">
        <nav className="container content-breadcrumb work-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Work</span>
        </nav>
        <WorkIndexBody />

        <section className="work-experience-band" data-scene="studio" aria-labelledby="work-experience-heading">
          <div className="container">
            <div className="work-experience-card">
              <p className="eyebrow folio-chapter">Interactive demos</p>
              <h2 id="work-experience-heading">Prefer to try it yourself?</h2>
              <p>
                Open working demos of a restaurant system, a property CRM and an online store. No signup, and nothing is sent.
              </p>
              <Link className="button button-ghost" href="/experience" prefetch={false}>Experience Our Work <ArrowIcon /></Link>
            </div>
          </div>
        </section>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
        />
      </main>
      </PageTransition>
      <SiteFooter currentYear={currentYear} />
    </>
  );
}
