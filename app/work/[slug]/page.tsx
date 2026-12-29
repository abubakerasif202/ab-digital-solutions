import { getDeviceShots } from "../device-shots";
import "./case-lighting.css";
import { designNotes } from "../design-notes";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { PageTransition } from "../../components/motion/PageTransition";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { Reveal } from "../../components/motion/Reveal";
import { artworkDimensions } from "../../artwork-dimensions";
import { ProjectArtwork, fillFrame, projectArtworkRatio } from "../../project-artwork";
import { findProject, formatCategory, isSoftwareProject, projectDestinationLabel, projectEnquiryLabel, projectVisitLabel, projects } from "../../project-data";
import { findService, serviceContactHref, servicePages } from "../../services/service-data";
import { landingPages, landingPath } from "../../services/landing-data";
import { SiteHeader } from "../../site-chrome";
import { SiteFooter } from "../../site-footer";
import { siteConfig } from "../../site-config";
import { ArrowIcon } from "../../icons";

// Art direction follows the project capture, not the sort position in the work index.
const lighting: Record<string, readonly [number, "split" | "cinematic" | "system"]> = {
  "jufaja-homes": [157, "cinematic"],
  "milestone-renovate": [41, "split"],
  "aftab-sons-transport": [5, "cinematic"],
  "247-inventory-system": [355, "system"],
  "adelaide-wholesale-tyres": [161, "split"],
  "247-truck-tyre-services": [3, "cinematic"],
  "maple-rentals": [49, "split"],
  "gala-rentals": [209, "cinematic"],
  "zq-removals": [81, "split"],
  "decent-development": [39, "cinematic"],
  "milestone-development": [43, "split"],
  "4-point-concrete": [29, "cinematic"],
  "1st-class-express": [51, "split"],
  "hf-removals-adelaide": [348, "cinematic"],
  "cheap-adelaide-removalist": [222, "split"],
  "fresh-stop": [144, "split"],
  "wild-pest-solutions": [31, "cinematic"],
  "on-call-trailers": [211, "split"],
  "mrk-removals-adelaide": [350, "cinematic"],
};

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = findProject((await params).slug);
  if (!project) return {};
  const projectType = isSoftwareProject(project) ? "software" : "website";
  // One pattern for all case studies so titles stay predictable and within 60 characters with the brand suffix.
  const title = `${project.titleName ?? project.name} Case Study`;
  const description = project.seoDescription ?? project.description;
  return {
    title,
    description,
    alternates: { canonical: `/work/${project.slug}` },
    openGraph: {
      title: `${title} | ${siteConfig.name}`,
      description,
      url: `/work/${project.slug}`,
      siteName: siteConfig.name,
      type: "website",
      locale: "en_AU",
      images: [
        {
          url: `/work/${project.slug}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: `${project.name} ${projectType} case study by ${siteConfig.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${siteConfig.name}`,
      description,
      images: [`/work/${project.slug}/opengraph-image`],
    },
  };
}

export default async function ProjectCaseStudyPage({ params }: Props) {
  const project = findProject((await params).slug);
  if (!project) notFound();
  const softwareProject = isSoftwareProject(project);

  const currentIndex = projects.findIndex((p) => p.slug === project.slug);
  const nextProject = projects[(currentIndex + 1) % projects.length];
  const previousProject = projects[(currentIndex - 1 + projects.length) % projects.length];
  // The service whose published proof cites this project; otherwise the service that matches the project type.
  const relatedService =
    servicePages.find((service) => service.proof.some((entry) => entry.slug === project.slug))
    ?? findService(softwareProject ? "custom-software-business-systems" : "web-design-sydney");
  // An audience page (tradies, small business) that cites this project as proof, when there is one.
  // Enquiry links open the form with that service selected and this project as an editable reference.
  const enquiryHref = `${relatedService ? `${serviceContactHref(relatedService)}&` : "/contact?"}project=${project.slug}`;
  const enquiryLabel = projectEnquiryLabel(project);
  const relatedLanding = landingPages.find((page) => page.kind === "audience" && page.proof.some((entry) => entry.slug === project.slug));
  const currentYear = new Date().getUTCFullYear();

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        name: `${project.name} ${softwareProject ? "Software" : "Website"} Case Study`,
        description: project.seoDescription ?? project.description,
        url: `${siteConfig.url}/work/${project.slug}`,
        mainEntityOfPage: `${siteConfig.url}/work/${project.slug}`,
        image: `${siteConfig.url}${project.image}`,
        inLanguage: "en-AU",
        isPartOf: { "@id": `${siteConfig.url}/#website` },
        author: { "@id": `${siteConfig.url}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
          { "@type": "ListItem", position: 2, name: "Work", item: `${siteConfig.url}/work` },
          {
            "@type": "ListItem",
            position: 3,
            name: project.name,
            item: `${siteConfig.url}/work/${project.slug}`,
          },
        ],
      },
    ],
  };

  const number = String(currentIndex + 1).padStart(2, "0");
  const total = String(projects.length).padStart(2, "0");
  const note = designNotes[project.slug];
  const approachHeading = note?.[0] ?? project.headline ?? `${project.tags[0]} for ${project.name}`;
  const [hue, variant] = lighting[project.slug] ?? [208, softwareProject ? "system" : currentIndex % 2 === 0 ? "cinematic" : "split"];
  const { mobile, scroll } = getDeviceShots(project);
  const related = projects.filter(item => item.slug !== project.slug && item.slug !== nextProject.slug &&
    item.goals.some(goal => project.goals.some(current => current === goal))).slice(0, 2);
  const nextHue = lighting[nextProject.slug]?.[0] ?? 208;
  const destinationLabel = projectDestinationLabel(project);
  const visitLabel = `${projectVisitLabel(project)} — ${project.name} (opens in a new tab)`;

  return (
    <>
      <SiteHeader />
      <PageTransition>
      <main className={`content-page case-study-page band-white gr-cs gr-cs--${variant}`} id="main-content" data-scene="case-study" style={{ "--case-hue": hue, "--next-hue": nextHue } as CSSProperties} data-track-view={`portfolio:${project.slug}`}>
        <header className="container gr-cs-hero">
          <nav className="content-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/work">Work</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{project.name}</span>
          </nav>

          <div className="gr-cs-hero-grid folio-arrival">
            <div className="gr-cs-hero-copy">
              <p className="eyebrow folio-chapter">Case study <span className="gr-kicker-num">{number} / {total}</span></p>
              <h1>{project.name}</h1>
              <p className="content-lead">{project.description}</p>
              <div className="content-actions">
                <a
                  className="button button-primary"
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="VISIT"
                  data-magnetic
                  aria-label={visitLabel}
                >
                  {projectVisitLabel(project)} <ArrowIcon />
                </a>
                <Link className="text-link" href={enquiryHref} data-magnetic>
                  {enquiryLabel} <ArrowIcon />
                </Link>
              </div>
            </div>
            <figure className="gr-cs-hero-media">
              <div className="browser-frame">
                <div className="browser-bar" aria-hidden="true">
                  <span>Project capture</span>
                  <span>{project.displayUrl}</span>
                </div>
                {/* Same name as the work-index card image, so it morphs between them. */}
                <div
                  className="case-study-hero-image"
                  style={{ aspectRatio: projectArtworkRatio(project), viewTransitionName: `project-${project.slug}` } as CSSProperties}
                >
                  <ProjectArtwork project={project} priority sizes={variant === "cinematic" ? "(max-width: 1390px) 92vw, 1280px" : "(max-width: 960px) 92vw, 50vw"} />
                </div>
              </div>
              <figcaption>
                <span>{project.sector}</span>
                <a href={project.image} target="_blank" rel="noopener noreferrer">
                  Full size <ArrowIcon /><span className="sr-only"> (opens in a new tab)</span>
                </a>
              </figcaption>
            </figure>
          </div>

          <Reveal className="case-study-meta gr-cs-meta">
            <div><span>Sector</span><strong>{project.sector}</strong></div>
            <div><span>Category</span><strong>{formatCategory(project.category)}</strong></div>
            <div><span>{project.region ? "Region" : project.techStack.length ? "Stack" : "Focus"}</span><strong>{project.region ?? (project.techStack.length ? project.techStack.join(" · ") : project.tags[0])}</strong></div>
            <div>
              <span>{destinationLabel}</span>
              <a href={project.url} target="_blank" rel="noopener noreferrer" data-cursor="VISIT" aria-label={`${project.displayUrl} (opens in a new tab)`}>
                {project.displayUrl} <ArrowIcon />
              </a>
            </div>
          </Reveal>
        </header>

        <section className="container gr-cs-story" aria-label="Case study overview and approach">
          <Reveal className="gr-cs-story-block">
            <h2 className="eyebrow">01 / Business challenge</h2>
            <p className="gr-cs-statement">{project.buyerOutcome?.problem ?? project.challenge ?? project.overview}</p>
            {(project.buyerOutcome?.problem || project.challenge) && (
              <>
                <h3 className="eyebrow">Overview</h3>
                <p className="case-study-body-text">{project.overview}</p>
              </>
            )}
          </Reveal>
          <Reveal className="gr-cs-story-block gr-cs-story-block--approach" delay={120}>
            <p className="eyebrow">02 / What was built</p>
            <h2>{approachHeading}</h2>
            {note && <p className="case-design-note">{note[1]}</p>}
            <p className="case-study-body-text">{project.solution}</p>
            {project.buyerOutcome && (
              <div className="case-outcome">
                <h3 className="eyebrow">What changed</h3>
                <p>{project.buyerOutcome.result}</p>
              </div>
            )}
          </Reveal>
        </section>

        {(mobile || scroll) && (
          <section className="container device-study" aria-label={`${project.name} responsive previews`}>
            <div className="device-copy">
              <h2>{scroll ? "Beyond the first screen." : "Staff access on mobile."}</h2>
              <p>{scroll ? "Open the full capture to explore the page at your own pace." : "Open the phone view to see the sign-in screen in detail."}</p>
              {scroll && <label className="device-pause"><input type="checkbox" /> Pause scrolling</label>}
              <a href={scroll ?? mobile} className="text-link" target="_blank" rel="noopener noreferrer">
                Open capture <ArrowIcon /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
            <div className="device-desk">
              <div className="device-computer">
                <div className="device-screen">
                  {scroll ? <Image src={scroll} alt={`${project.name} — extended desktop homepage capture`} width={960} height={2136} sizes="(max-width: 760px) 78vw, 54vw" /> :
                    <ProjectArtwork project={project} sizes="(max-width: 760px) 78vw, 54vw" />}
                </div>
              </div>
              {mobile && <a className="device-phone" href={mobile} target="_blank" rel="noopener noreferrer">
                <Image src={mobile} width={390} height={844} sizes="(max-width: 760px) 20vw, 160px" alt={`Open ${project.name} mobile capture (opens in a new tab)`} />
              </a>}
            </div>
          </section>
        )}

        <section className="gr-cs-features" aria-labelledby="features-heading">
          <div className="container gr-cs-features-grid">
            <Reveal className="gr-cs-features-head">
              <p className="eyebrow">03 / Delivered capability &amp; stack</p>
              <h2 id="features-heading">The work <em>in detail.</em></h2>
              <div className="gr-cs-capabilities">
                {project.searchImplementation && (
                  <div>
                    <h3>Search visibility</h3>
                    <p>{project.searchImplementation}</p>
                  </div>
                )}
                {project.enquiryWorkflow && (
                  <div>
                    <h3>Booking and enquiries</h3>
                    <p>{project.enquiryWorkflow}</p>
                  </div>
                )}
                <h3>Capabilities</h3>
                <div className="sidebar-tags">
                  {project.tags.map((tag) => <span key={tag} className="project-tag-pill">{tag}</span>)}
                </div>
                {project.techStack.length > 0 ? <h3>Project technology</h3> : null}
                <div className="sidebar-tech">
                  {project.techStack.map((tech) => <span key={tech} className="tech-pill">{tech}</span>)}
                </div>
              </div>
            </Reveal>
            <ol className="gr-cs-feature-list">
              {project.keyFeatures.map((feature, idx) => (
                <li key={feature}>
                  <Reveal className="gr-cs-feature-row" delay={idx * 90}>
                    <span className="gr-cs-feature-num" aria-hidden="true">{String(idx + 1).padStart(2, "0")}</span>
                    <span>{feature}</span>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {project.gallery && <section className="container gr-cs-detail" aria-labelledby="visual-showcase-heading">
          <Reveal className="gr-cs-detail-head">
            <p className="eyebrow">04 / A closer look</p>
            <h2 id="visual-showcase-heading">{softwareProject ? "The public staff-access experience." : `${project.name}, on screen.`}</h2>
          </Reveal>
            <ul className="gr-cs-gallery" role="list" aria-label={`${project.name} website screens`}>
              {project.gallery.map((shot, idx) => (
                <li key={shot.src}>
                  <Reveal as="div" delay={idx * 110}>
                    <figure>
                    <div className="gr-cs-gallery-frame" style={{ aspectRatio: shot.aspectRatio ?? projectArtworkRatio(project) }}>
                      <Image src={shot.src} alt={shot.alt} {...artworkDimensions(shot.aspectRatio ?? projectArtworkRatio(project))} style={fillFrame} loading="lazy" sizes="(max-width: 720px) 90vw, 44vw" />
                    </div>
                    <figcaption>
                      {shot.caption}{" "}
                      <a href={shot.src} target="_blank" rel="noopener noreferrer">
                        Full size <span className="sr-only">{shot.alt} (opens in a new tab)</span><ArrowIcon />
                      </a>
                    </figcaption>
                    </figure>
                  </Reveal>
                </li>
              ))}
            </ul>
        </section>}

        <section className="gr-cs-live" aria-labelledby="live-proof-heading">
          <Reveal className="container gr-cs-live-inner">
            <div>
              <p className="eyebrow">{destinationLabel}</p>
              <h2 id="live-proof-heading">{project.destination === "unavailable" ? "Project destination" : "Beyond the folio."}</h2>
              <p>
                {project.destination === "unavailable"
                  ? "The external project website was unavailable during my latest check. The case study above documents the delivered work."
                  : project.destination === "hosted-showcase"
                    ? "Explore the hosted website showcase. This address is separate from a verified client production domain."
                    : softwareProject
                  ? "Continue to the secure production system to view its public staff access experience."
                  : "Continue to the client website when you are ready to explore the published experience."}
              </p>
            </div>
            <a
              className="button button-primary"
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="VISIT"
              data-magnetic
              aria-label={visitLabel}
            >
              {projectVisitLabel(project)} <ArrowIcon />
            </a>
          </Reveal>
        </section>

        <nav className="container gr-cs-more" aria-label="Related pages">
          {related.map(item => (
            <Link key={item.slug} href={`/work/${item.slug}`} prefetch={false}><span>Related work</span>{item.name} <ArrowIcon direction="right" /></Link>
          ))}
          {relatedService ? (
            <Link href={`/services/${relatedService.slug}`}><span>Related service</span>{relatedService.title} <ArrowIcon direction="right" /></Link>
          ) : null}
          {relatedLanding ? (
            <Link href={landingPath(relatedLanding)}><span>Related page</span>{relatedLanding.title} <ArrowIcon direction="right" /></Link>
          ) : null}
          <Link href={`/work/${previousProject.slug}`}><span>Previous project</span>{previousProject.name} <ArrowIcon direction="right" /></Link>
          <Link href="/work"><span>All work</span>{projects.length} case studies <ArrowIcon direction="right" /></Link>
        </nav>

        <nav className="next-project-nav gr-cs-next" aria-label="Next Project">
          <Link className="gr-cs-next-link" href={`/work/${nextProject.slug}`} prefetch={false} data-cursor="VIEW">
            <div className="container gr-cs-next-inner">
              <div>
                <span className="gr-kicker">Next case study / {String(projects.indexOf(nextProject) + 1).padStart(2, "0")}</span>
                <h2 className="gr-cs-next-title">{nextProject.name}</h2>
                <span className="gr-cs-next-cta">View case study <ArrowIcon /></span>
              </div>
              <div className="gr-cs-next-media" aria-hidden="true">
                <ProjectArtwork project={nextProject} sizes="(max-width: 860px) 92vw, 42vw" />
              </div>
            </div>
          </Link>
        </nav>

        <aside className="gr-final-cta band-subtle folio-section" aria-label="Start your project">
          <Reveal className="container gr-final-cta-inner">
            <p className="eyebrow">Request a free quote</p>
            <h2>Need something similar for <em>your business?</em></h2>
            <div className="content-actions">
              <Link className="button button-primary" href={enquiryHref} data-magnetic>
                {enquiryLabel} <ArrowIcon direction="right" />
              </Link>
              <a className="button button-ghost" href={`tel:${siteConfig.phoneInternational}`}>
                Call {siteConfig.phoneDisplay}
              </a>
            </div>
          </Reveal>
        </aside>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
        />
      </main>
      </PageTransition>
      <SiteFooter currentYear={currentYear} home />
    </>
  );
}
