import { currentSydneyYear } from "../current-year";
import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "../components/motion/PageTransition";
import { demoCatalog, demoEnquiryPath, demoPath } from "../demo/catalog";
import type { DemoSlug } from "../demo/catalog";
import { ArrowIcon } from "../icons";
import { SiteHeader } from "../site-chrome";
import { SiteFooter } from "../site-footer";
import { siteConfig } from "../site-config";
import { DeviceTheatre, ExploreLink } from "./DeviceTheatre";
import { ShowcaseCard } from "./ShowcaseCard";
import type { ShowcaseFeature } from "./ShowcaseCard";

import styles from "./experience.module.css";

const title = "Interactive Web & Software Demos | AB Web Studio";
const description =
  "Try live interactive demos of websites, online stores and business software built by AB Web Studio: restaurant ordering, real estate CRM and e-commerce.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/experience" },
  openGraph: { title, description, url: "/experience", siteName: siteConfig.name, type: "website", locale: "en_AU", images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Interactive AB Web Studio demonstrations" }] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

const previews: Record<DemoSlug, readonly ShowcaseFeature[]> = {
  "ember-olive": [
    { region: "ordering", label: "Online ordering", detail: "Customise a dish, pick pickup or delivery, apply a code and pay with a simulated card." },
    { region: "kitchen", label: "Kitchen display", detail: "Your order lands on the kitchen board the moment it is placed; bump it and it moves on." },
    { region: "tracking", label: "Live tracking", detail: "The customer's progress screen follows every status change made in the kitchen." },
    { region: "analytics", label: "Sales analytics", detail: "Revenue, busy hours, best sellers and stock levels update with each order." },
  ],
  aurel: [
    { region: "listings", label: "Listings and search", detail: "Filter by suburb, price and bedrooms, browse galleries, save favourites and compare." },
    { region: "inspection", label: "Inspection booking", detail: "Book a time on a listing and it appears in the agent's calendar straight away." },
    { region: "pipeline", label: "Sales pipeline", detail: "Drag deals between stages, or move them with the keyboard, and watch weighted value change." },
  ],
  vanta: [
    { region: "storefront", label: "Storefront", detail: "Filter, pick a colour and variant, add to cart and check out with promo codes." },
    { region: "inventory", label: "Inventory", detail: "Each sale reduces stock and raises a low-stock alert when a threshold is crossed." },
    { region: "analytics", label: "Live analytics", detail: "Revenue, orders and insights update from the sales you make, with refunds you can simulate." },
  ],
};

const facts = ["No account needed", "Simulated payments", "Reset anytime"];

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": `${siteConfig.url}/experience#webpage`,
      name: "Experience Our Work",
      description,
      url: `${siteConfig.url}/experience`,
      isPartOf: { "@id": `${siteConfig.url}/#website` },
      publisher: { "@id": `${siteConfig.url}/#organization` },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: demoCatalog.map((demo, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: `${demo.name}: ${demo.product} (interactive demonstration)`,
        })),
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "Experience Our Work", item: `${siteConfig.url}/experience` },
      ],
    },
  ],
};

export default function ExperiencePage() {
  return (
    <>
      <SiteHeader />
      <PageTransition>
        <main className={`${styles.page} band-white`} id="main-content">
          <header className={`container ${styles.hero}`}>
            <div className={styles.pitch}>
              <nav className="content-breadcrumb" aria-label="Breadcrumb">
                <Link href="/" prefetch={false}>Home</Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Experience Our Work</span>
              </nav>
              <p className="eyebrow folio-chapter">Experience Our Work</p>
              <h1>Try our <em>interactive demos.</em></h1>
              <p className={styles.lede}>
                Real interactions. Working features. No signup required.
              </p>
              <ExploreLink />
            </div>
            <DeviceTheatre />
            <ul className={styles.facts} role="list">
              {facts.map((fact) => <li key={fact}>{fact}</li>)}
            </ul>
          </header>

          <div id="live-demos" className={`container ${styles.list}`}>
            {demoCatalog.map((demo, index) => (
              <ShowcaseCard
                key={demo.slug}
                slug={demo.slug}
                flip={index % 2 === 1}
                priority={index === 0}
                features={previews[demo.slug]}
                intro={(
                  <>
                    <p className={styles.index}><span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span> {demo.industry}</p>
                    <h2>{demo.name}</h2>
                    <p className={styles.product}>{demo.product}</p>
                  </>
                )}
                actions={(
                  <div className={styles.actions}>
                    <Link className={`button ${styles.rubyBtn}`} href={demoPath(demo.slug)} prefetch={false}>
                      Launch Live Demo <ArrowIcon direction="right" />
                    </Link>
                    <Link className={`button ${styles.goldGhostBtn}`} href={demoPath(demo.slug, "admin")} prefetch={false}>
                      Explore Admin Panel
                    </Link>
                    <Link className={styles.similar} href={demoEnquiryPath(demo.slug)} prefetch={false}>
                      Request Similar Project
                    </Link>
                  </div>
                )}
              />
            ))}
          </div>

          <section className={`container ${styles.closing}`} aria-labelledby="experience-closing">
            <p className="eyebrow folio-chapter">Your business next</p>
            <h2 id="experience-closing">Imagine What We Could <em>Build for You.</em></h2>
            <p>
              These demos show fictional businesses. Tell us what your customers need and which tasks take your team the most time.
              </p>
            <div className={styles.actions}>
              <Link className={`button ${styles.rubyBtn}`} href="/contact#project-enquiry" prefetch={false}>Start a project <ArrowIcon direction="right" /></Link>
              <Link className={`button ${styles.goldGhostBtn}`} href="/work" prefetch={false}>See client work</Link>
            </div>
          </section>

          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
        </main>
      </PageTransition>
      <SiteFooter currentYear={currentSydneyYear()} />
    </>
  );
}
