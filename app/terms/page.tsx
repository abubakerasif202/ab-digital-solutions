import { currentSydneyYear } from "../current-year";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "../site-chrome";
import { SiteFooter } from "../site-footer";
import { siteConfig } from "../site-config";

const description = `Website terms of use for ${siteConfig.name}: site content, project proposals, intellectual property, external links and governing law in NSW, Australia.`;

export const metadata: Metadata = {
  title: "Terms of Use",
  description,
  alternates: { canonical: "/terms" },
  openGraph: {
    title: `Terms of Use | ${siteConfig.name}`,
    description,
    url: "/terms",
    siteName: siteConfig.name,
    type: "website",
    locale: "en_AU",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: siteConfig.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Terms of Use | ${siteConfig.name}`,
    description,
    images: ["/opengraph-image"],
  },
};

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${siteConfig.url}/terms#webpage`,
      name: "Terms of Use",
      description,
      url: `${siteConfig.url}/terms`,
      inLanguage: "en-AU",
      isPartOf: { "@id": `${siteConfig.url}/#website` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "Terms of Use", item: `${siteConfig.url}/terms` },
      ],
    },
  ],
};

const sections = [
  ["site-info", "Website information and estimates"],
  ["proposals", "Project proposals and scope"],
  ["ip", "Intellectual property"],
  ["links", "External websites and interactive demos"],
  ["liability", "Liability and Australian Consumer Law"],
  ["terms-contact", "Governing law and contact"],
] as const;

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="band-white legal-page" id="main-content">
        <div className="container content-shell">
          <nav className="content-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Terms of use</span>
          </nav>
          <header className="legal-hero folio-heading folio-arrival">
            <p className="eyebrow folio-chapter">Studio policy / Australia</p>
            <h1>Website terms of use</h1>
            <p className="content-lead">These terms govern your use of the AB Web Studio website and explain how published pricing ranges, demos and enquiries are handled.</p>
          </header>
          <div className="legal-layout">
            <nav className="legal-toc" aria-labelledby="legal-toc-heading">
              <h2 id="legal-toc-heading" className="eyebrow">On this page</h2>
              <ol role="list">
                {sections.map(([id, title], index) => (
                  <li key={id}>
                    <a href={`#${id}`}>
                      <span className="folio-index" aria-hidden="true">0{index + 1}</span>
                      {title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            <div className="legal-body">
              <section id="site-info">
                <h2>Website information and estimates</h2>
                <p>Content on this website, including starting prices, typical project ranges and guides, is general information to help you understand our services. Nothing on this website constitutes a binding offer or fixed quote for a specific project.</p>
              </section>
              <section id="proposals">
                <h2>Project proposals and scope</h2>
                <p>Submitting an enquiry through our contact form, email, phone or WhatsApp does not create a client agreement. Project deliverables, timelines, payment milestones and commercial terms are confirmed separately in a written proposal accepted by both parties before work begins.</p>
              </section>
              <section id="ip">
                <h2>Intellectual property</h2>
                <p>Unless stated otherwise, the design, text, code and original brand assets on this website belong to AB Web Studio. Client names, trademarks and website captures shown in our portfolio remain the property of their respective owners and are presented to document completed work.</p>
              </section>
              <section id="links">
                <h2>External websites and interactive demos</h2>
                <p>Links to client websites and third-party services are provided for reference; AB Web Studio is not responsible for the ongoing availability or content of external websites. Interactive demonstrations under our experience section show fictional businesses, run locally in your browser and do not process real orders, bookings or payments.</p>
              </section>
              <section id="liability">
                <h2>Liability and Australian Consumer Law</h2>
                <p>We aim to keep website content accurate and available, but we do not warrant uninterrupted access or error-free operation. Nothing in these terms excludes, restricts or modifies any consumer guarantee, right or remedy that cannot lawfully be excluded under the Australian Consumer Law.</p>
              </section>
              <section id="terms-contact">
                <h2>Governing law and contact</h2>
                <p>These terms are governed by the laws of New South Wales, Australia. {siteConfig.name} (ABN {siteConfig.abn}) operates from Sydney, NSW. For questions about these terms or our <Link href="/privacy">Privacy Policy</Link>, email <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a> or call <a href={`tel:${siteConfig.phoneInternational}`}>{siteConfig.phoneDisplay}</a>.</p>
              </section>
              <Link className="button button-ghost" href="/">Back to home</Link>
            </div>
          </div>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      </main>
      <SiteFooter currentYear={currentSydneyYear()} />
    </>
  );
}
