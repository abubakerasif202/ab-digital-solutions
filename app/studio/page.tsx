import { currentSydneyYear } from "../current-year";
import { departments, isDepartment } from "./departments";
import { areaOrder } from "./studio-state";
import { StudioArrow } from "./StudioArrow";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "../site-chrome";
import { SiteFooter } from "../site-footer";
import { StudioExperience } from "./StudioExperience";
import { studioProcess, studioProjects, studioServices } from "./studio-data";
import { siteConfig } from "../site-config";
import styles from "./studio.module.css";

const description = "Tour AB Web Studio in Sydney in 3D. Browse client websites, follow a booking enquiry and explore web design, online stores and local SEO.";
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
        <div className={styles.directoryIntro}><p className={`${styles.kicker} folio-chapter`}>The studio directory</p><h2 id="directory-title">Projects and services</h2><p>Browse all nine rooms at your own pace. Open a case study, compare services or tell our Sydney team what you need.</p><Link href="/contact#project-enquiry" className="button button-primary">Start a project <StudioArrow /></Link></div>
        <div className={styles.directoryItems}>
          <article><p className={styles.kicker}>01 / Reception</p><h3>Meet the founder</h3><p>Abubakar Asif leads our independent Sydney studio. We design websites, online shops and tools for the teams that run them.</p><Link href="/about">Meet the studio <StudioArrow /></Link></article>
          <article><p className={styles.kicker}>02 / Portfolio gallery</p><h3>Explore the portfolio</h3><p>Choose from {studioProjects.length} case studies. Each explains the brief and shows what we built, with links to live sites or showcases where available.</p><details><summary>Browse the projects</summary><ul>{studioProjects.map((project) => <li key={project.slug}><Link href={`/work/${project.slug}`}>{project.name}</Link></li>)}</ul></details><Link href="/work">View all work <StudioArrow /></Link></article>
          <article><p className={styles.kicker}>03 / Services atelier</p><h3>What do you need help with?</h3><ul>{studioServices.map((service) => <li key={service.title}><Link href={service.href}>{service.title}</Link></li>)}</ul><Link href="/services">Explore services <StudioArrow /></Link></article>
          {areaOrder.map((area, index) => {
            if (!isDepartment(area)) return null;
            const room = departments[area];
            return <article key={area}>
              <p className={styles.kicker}>{String(index + 1).padStart(2, "0")} / {room.title}</p>
              <h3>{room.heading}</h3>
              <p>{room.copy}</p>
              <Link href={room.service ?? "/contact"}>{room.service ? "Explore this service" : "Contact the studio"} <StudioArrow /></Link>
            </article>;
          })}
          <article><p className={styles.kicker}>09 / Consultation lounge</p><h3>Plan your project</h3><p>Send your current website if you have one, the change you need and any deadline. Here’s how we take it from there.</p><ol className={styles.process} aria-label="How a project runs">{studioProcess.map(([title, text], index) => <li key={title}><span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><strong>{title}</strong><em>{text}</em></li>)}</ol><Link href="/contact#project-enquiry">Start a project <StudioArrow /></Link></article>
        </div>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(studioSchema).replace(/</g, "\\u003c") }} />
    </main>
    <SiteFooter currentYear={currentSydneyYear()} />
  </>;
}
