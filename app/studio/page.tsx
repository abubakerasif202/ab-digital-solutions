import { StudioArrow } from "./StudioArrow";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "../site-chrome";
import { SiteFooter } from "../site-footer";
import { StudioExperience } from "./StudioExperience";
import { studioProcess, studioProjects, studioServices } from "./studio-data";
import { siteConfig } from "../site-config";
import styles from "./studio.module.css";

const description = "Step inside AB Web Studio: an interactive architectural studio with real project case studies, websites, online stores, SEO and custom business systems.";
export const metadata: Metadata = {
  title: "The Virtual Studio",
  description,
  alternates: { canonical: "/studio" },
  // A page openGraph replaces the layout's entirely, so restate the shared fields.
  openGraph: { title: "The Virtual Studio | AB Web Studio", description, url: "/studio", siteName: siteConfig.name, type: "website", locale: "en_AU", images: [{ url: "/studio/studio-poster.png", width: 1440, height: 900, alt: "AB Web Studio original architectural virtual studio" }] },
  twitter: { card: "summary_large_image", title: "The Virtual Studio | AB Web Studio", description, images: ["/studio/studio-poster.png"] },
};

const studioSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${siteConfig.url}/studio#webpage`,
      name: "The Virtual Studio",
      description,
      url: `${siteConfig.url}/studio`,
      inLanguage: "en-AU",
      isPartOf: { "@id": `${siteConfig.url}/#website` },
      about: { "@id": `${siteConfig.url}/#organization` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "The Virtual Studio", item: `${siteConfig.url}/studio` },
      ],
    },
  ],
};

export default function StudioPage() {
  return <>
    <SiteHeader />
    <main id="main-content" className={styles.page}>
      <StudioExperience projects={studioProjects} services={studioServices} />
      <section id="studio-content" tabIndex={-1} className={`${styles.directorySurface} paper`} aria-labelledby="directory-title">
        <div className={`${styles.directory} container`}>
        <div className={styles.directoryIntro}><p className={`${styles.kicker} folio-chapter`}>The studio directory</p><h2 id="directory-title">Projects and services</h2><p>The studio is a virtual expression of AB Web Studio, an independent digital studio in Sydney. Explore the same work and services here, with or without 3D.</p><Link href="/contact" className="button button-primary">Start a project <StudioArrow /></Link></div>
        <div className={styles.directoryItems}>
          <article><p className={styles.kicker}>01 / Reception</p><h3>Welcome to AB.</h3><p>Design-led websites. Purpose-built technology. Meet the studio and the thinking behind the work.</p><Link href="/about">Meet the studio <StudioArrow /></Link></article>
          <article><p className={styles.kicker}>02 / Portfolio gallery</p><h3>Real work. Real context.</h3><p>Explore {studioProjects.length} project case studies, including public websites, hosted showcases and business systems. Each case study explains its destination.</p><details><summary>Browse the projects</summary><ul>{studioProjects.map((project) => <li key={project.slug}><Link href={`/work/${project.slug}`}>{project.name}</Link></li>)}</ul></details><Link href="/work">View all work <StudioArrow /></Link></article>
          <article><p className={styles.kicker}>03 / Services atelier</p><h3>From ambition to execution.</h3><ul>{studioServices.map((service) => <li key={service.title}><Link href={service.href}>{service.title}</Link></li>)}</ul><Link href="/services">Explore services <StudioArrow /></Link></article>
          <article><p className={styles.kicker}>04 / Consultation lounge</p><h3>Bring your next idea.</h3><p>Tell us about your business, your goals and what you already have. We reply with a practical next step.</p><ol className={styles.process} aria-label="How a project runs">{studioProcess.map(([title, text], index) => <li key={title}><span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><strong>{title}</strong><em>{text}</em></li>)}</ol><Link href="/contact">Start a project <StudioArrow /></Link></article>
        </div>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(studioSchema).replace(/</g, "\\u003c") }} />
    </main>
    <SiteFooter currentYear={new Date().getUTCFullYear()} />
  </>;
}
