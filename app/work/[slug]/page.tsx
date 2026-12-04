import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { PageTransition } from "../../components/motion/PageTransition";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { Reveal } from "../../components/motion/Reveal";
import { artworkDimensions } from "../../artwork-dimensions";
import { ProjectArtwork, fillFrame, projectArtworkRatio } from "../../project-artwork";
import { findProject, formatCategory, isSoftwareProject, projectDestinationLabel, projectVisitLabel, projects } from "../../project-data";
import { findService, serviceContactHref, servicePages } from "../../services/service-data";
import { landingPages, landingPath } from "../../services/landing-data";
import { SiteHeader } from "../../site-chrome";
import { SiteFooter } from "../../site-footer";
import { siteConfig } from "../../site-config";
import { ArrowIcon } from "../../icons";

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
  // Quote buttons open the enquiry form with that service already selected.
  const quoteHref = relatedService ? serviceContactHref(relatedService) : "/contact";
  const relatedLanding = landingPages.find((page) => page.kind === "audience" && page.proof.some((entry) => entry.slug === project.slug));
  const currentYear = new Date().getUTCFullYear();

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        name: `${project.name} ${softwareProject ? "Software" : "Website"} Case Study`,
        description: project.description,
        url: `${siteConfig.url}/work/${project.slug}`,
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
  const approachHeading = project.headline ?? `${project.tags[0]} for ${project.name}`;
  // Three presentations share one system so consecutive case studies never
  // feel identical: live software gets a dark system frame, websites
  // alternate between a cinematic full-width hero and an editorial split.
  const variant = project.slug === "wild-pest-solutions" ? "cinematic" : softwareProject ? "system" : currentIndex % 2 === 0 ? "cinematic" : "split";
  const destinationLabel = projectDestinationLabel(project);
  const visitLabel = `${projectVisitLabel(project)} — ${project.name} (opens in a new tab)`;

  return (
    <>
      <SiteHeader />
      <PageTransition>
      <main className={`content-page case-study-page gr-cs cinema-interior cinema-case-study gr-cs--${variant}${project.slug === "wild-pest-solutions" ? " gr-cs--wild-pest" : ""}`} id="main-content">
        <header className="container gr-cs-hero">
          <nav className="content-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/work">Work</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{project.name}</span>
          </nav>

          <div className="gr-cs-hero-grid">
            <div className="gr-cs-hero-copy">
              <p className="eyebrow cinema-chapter-label">Case study <span className="gr-kicker-num">{number} / {total}</span></p>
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
                <Link className="button button-ghost" href={quoteHref} data-magnetic>
                  Get a Website Quote <ArrowIcon />
                </Link>
              </div>
            </div>
            <span className="gr-number gr-cs-number" aria-hidden="true">{number}</span>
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

        <div className="gr-cs-hero-media">
          <div className="container">
            <div className="browser-frame">
              <div className="browser-bar" aria-hidden="true">
                <i /><i /><i />
                <span>{project.displayUrl}</span>
              </div>
              {/* Same name as the work-index card image, so it morphs between them. */}
              <div
                className="case-study-hero-image"
                style={{ aspectRatio: projectArtworkRatio(project), viewTransitionName: `project-${project.slug}` } as CSSProperties}
              >
                <ProjectArtwork project={project} priority sizes="(max-width: 1040px) 100vw, 1440px" />
              </div>
            </div>
          </div>
        </div>

        <section className="container gr-cs-story" aria-label="Case study overview and approach">
          <Reveal className="gr-cs-story-block">
            <h2 className="eyebrow">01 / Client overview</h2>
            <p className="gr-cs-statement">{project.overview}</p>
            {project.challenge && (
              <>
                <h3 className="eyebrow">Business challenge</h3>
                <p className="case-study-body-text">{project.challenge}</p>
              </>
            )}
          </Reveal>
          <Reveal className="gr-cs-story-block gr-cs-story-block--approach" delay={120}>
            <p className="eyebrow">02 / Design strategy</p>
            <h2>{approachHeading}</h2>
            <p className="case-study-body-text">{project.solution}</p>
          </Reveal>
        </section>

        <section className="gr-cs-features cinema-paper" aria-labelledby="features-heading">
          <div className="container gr-cs-features-grid">
            <Reveal className="gr-cs-features-head">
              <p className="eyebrow">03 / Technical implementation</p>
              <h2 id="features-heading">{project.name}: <span className="accent-serif">in detail.</span></h2>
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

        <section className="container gr-cs-detail" aria-labelledby="visual-showcase-heading">
          <Reveal className="gr-cs-detail-head">
            <p className="eyebrow">04 / A closer look</p>
            <h2 id="visual-showcase-heading">{softwareProject ? "The public staff-access experience." : `${project.name}, on screen.`}</h2>
          </Reveal>
          <Reveal variant="mask" className="gr-cs-pan gr-cut-lg" style={{ aspectRatio: projectArtworkRatio(project) }}>
            <ProjectArtwork project={project} sizes="(max-width: 860px) 100vw, 1440px" />
          </Reveal>
          <p className="gr-cs-pan-caption">{softwareProject ? "Public sign-in capture only. Internal records remain private." : `Desktop homepage capture · ${project.displayUrl}`}</p>
          {project.gallery ? (
            <ul className="gr-cs-gallery" aria-label={`${project.name} website screens`}>
              {project.gallery.map((shot, idx) => (
                <li key={shot.src}>
                  <Reveal as="div" delay={idx * 110}>
                    <figure>
                    <div className="gr-cs-gallery-frame" style={{ aspectRatio: shot.aspectRatio ?? projectArtworkRatio(project) }}>
                      <Image src={shot.src} alt={shot.alt} {...artworkDimensions(shot.aspectRatio ?? projectArtworkRatio(project))} style={fillFrame} loading="lazy" sizes="(max-width: 860px) 100vw, 33vw" />
                    </div>
                    <figcaption>{shot.caption}</figcaption>
                    </figure>
                  </Reveal>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className="gr-cs-live" aria-labelledby="live-proof-heading">
          <Reveal className="container gr-cs-live-inner">
            <div>
              <p className="eyebrow">{destinationLabel}</p>
              <h2 id="live-proof-heading">See {project.name} <span className="accent-serif">in action.</span></h2>
              <p>
                {project.destination === "unavailable"
                  ? "The external project website was unavailable during our latest check. The case study above documents the delivered work."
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
          <Link className="gr-cs-next-link" href={`/work/${nextProject.slug}`} data-cursor="VIEW">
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

        <aside className="gr-final-cta" aria-label="Start your project">
          <Reveal className="container gr-final-cta-inner">
            <p className="eyebrow">Have a project in mind?</p>
            <h2>
              {project.ctaHeadline ? (
                <>{project.ctaHeadline.lead.trimEnd()} <span className="accent-serif">{project.ctaHeadline.accent.trimStart()}</span></>
              ) : (
                <>Let&apos;s create a digital experience with a clear <span className="accent-serif">commercial purpose.</span></>
              )}
            </h2>
            <div className="content-actions">
              <Link className="button button-primary" href={quoteHref} data-magnetic>
                Get a Website Quote <ArrowIcon />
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
      <SiteFooter currentYear={currentYear} />
    </>
  );
}
