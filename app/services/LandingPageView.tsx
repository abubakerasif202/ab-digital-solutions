import { currentSydneyYear } from "../current-year";
import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { PageTransition } from "../components/motion/PageTransition";
import { ArrowIcon } from "../icons";
import { ProjectArtwork } from "../project-artwork";
import { SiteHeader } from "../site-chrome";
import { siteConfig } from "../site-config";
import { SiteFooter } from "../site-footer";
import { landingContactHref, landingPath, pricingGuideRanges, type LandingPage } from "./landing-data";
import { FaqList, faqSchema, jsonLd, LinkList, ProofShowcase, resolveProof, type ResolvedProof } from "./service-sections";

export function landingMetadata(page: LandingPage): Metadata {
  const path = landingPath(page);
  const { seoTitle: title, seoDescription: description } = page;
  return {
    // SEO titles already end with the brand, so they bypass the layout title template.
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: siteConfig.name,
      type: page.kind === "guide" ? "article" : "website",
      locale: "en_AU",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${page.title} by ${siteConfig.name}` }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
  };
}

/** Breadcrumb trail shared by the visible navigation and the BreadcrumbList schema. */
function breadcrumbs(page: LandingPage) {
  const trail = [{ name: "Home", path: "/" }];
  if (page.kind === "guide") trail.push({ name: "Guides", path: "/guides" });
  else trail.push({ name: "Services", path: "/services" });
  trail.push({ name: page.title, path: landingPath(page) });
  return trail;
}

function pageSchema(page: LandingPage) {
  const url = `${siteConfig.url}${landingPath(page)}`;
  const organization = { "@id": `${siteConfig.url}/#organization`, name: siteConfig.name };
  const main = page.kind === "guide"
    ? {
        "@type": "Article",
        headline: page.h1,
        description: page.seoDescription,
        url,
        mainEntityOfPage: url,
        inLanguage: "en-AU",
        datePublished: "datePublished" in page && page.datePublished ? page.datePublished : page.lastModified,
        dateModified: page.lastModified,
        author: { "@id": `${siteConfig.url}/#founder` },
        publisher: organization,
        image: `${siteConfig.url}/opengraph-image`,
      }
    : {
        "@type": "Service",
        name: page.h1,
        serviceType: page.serviceType,
        description: page.seoDescription,
        url,
        provider: { ...organization, email: siteConfig.email },
        areaServed: page.areaServed.map((name) => ({ "@type": "Place", name })),
      };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: page.seoTitle,
        isPartOf: { "@id": `${siteConfig.url}/#website` },
        about: { "@id": `${siteConfig.url}/#organization` },
        inLanguage: "en-AU",
      },
      main,
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs(page).map(({ name, path }, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name,
          item: `${siteConfig.url}${path === "/" ? "" : path}`,
        })),
      },
      faqSchema(page.faqs),
    ],
  };
}

export function LandingPageView({ page }: { page: LandingPage }) {
  const contactHref = landingContactHref(page);
  const proof = resolveProof(page.slug, page.proof);
  const heroProject = proof[0]?.project;
  const trail = breadcrumbs(page);
  const isGuide = page.kind === "guide";

  return (
    <>
      <SiteHeader />
      <PageTransition>
        <main
          className={`content-page service-page service-landing band-white${isGuide ? " service-landing--guide" : ""}`}
          id="main-content"
          data-scene="services"
          data-track-view={isGuide ? "pricing_guide" : undefined}
        >
          <div className="container content-shell">
            <nav className="content-breadcrumb" aria-label="Breadcrumb">
              {trail.map(({ name, path }, index) => index < trail.length - 1 ? (
                <Fragment key={path}>
                  <Link href={path}>{name}</Link>
                  <span aria-hidden="true">/</span>
                </Fragment>
              ) : (
                <span key={path} aria-current="page">{name}</span>
              ))}
            </nav>

            <header className="service-hero">
              <div className="service-hero-copy folio-arrival">
                <p className="eyebrow folio-chapter">{page.eyebrow}</p>
                <h1>{page.h1}</h1>
                <p className="content-lead">{page.intro}</p>
                {isGuide && (
                  <p className="eyebrow">
                    By <Link href="/about">Abubakar Asif</Link> · Founder &amp; Lead Developer · Updated <time dateTime={page.lastModified}>{page.lastModified}</time>
                  </p>
                )}
                <div className="content-actions">
                  <Link className="button button-primary" href={contactHref}>{page.ctaLabel} <ArrowIcon /></Link>
                  <a className="button button-ghost" href={`tel:${siteConfig.phoneInternational}`}>Call {siteConfig.phoneDisplay}</a>
                </div>
              </div>
              {heroProject && (
                // Decorative detail crop; the same project is linked in full below.
                <figure className="service-hero-visual cinema-service-cover">
                  <div className="service-hero-visual-frame">
                    <ProjectArtwork project={heroProject} priority sizes="(max-width: 860px) 90vw, 48vw" />
                  </div>
                  <figcaption>
                    <span>Design in practice</span>
                    {heroProject.name}
                  </figcaption>
                </figure>
              )}
              {isGuide && (
                <nav className="folio-guide-index" aria-label="In this guide">
                  <p className="eyebrow">In this guide</p>
                  <ol role="list">
                    {page.sections.map((section, index) => (
                      <li key={section.id}><a href={`#${section.id}`}><span className="folio-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>{section.eyebrow}<ArrowIcon direction="down-right" /></a></li>
                    ))}
                  </ol>
                </nav>
              )}
            </header>

            {page.sections.map((section) => (
              <section className="service-context service-landing-section" aria-labelledby={section.id} key={section.id}>
                <p className="eyebrow">{section.eyebrow}</p>
                <div>
                  <h2 id={section.id}>{section.heading}</h2>
                  {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  {isGuide && section.id === "typical-ranges" && (
                    <dl className="folio-price-ledger">
                      {pricingGuideRanges.map(([name, price, scope]) => (
                        <div key={name} id={name === pricingGuideRanges[0][0] ? "starter-websites" : undefined}><dt>{name}</dt><dd>{price}{scope && <small>{scope}</small>}</dd></div>
                      ))}
                    </dl>
                  )}
                  {"points" in section && section.points && (
                    <ul className="service-landing-points">
                      {section.points.map((point) => <li key={point}>{point}</li>)}
                    </ul>
                  )}
                </div>
              </section>
            ))}

            {proof.length > 0 && "proofHeading" in page && (
              <ProofShowcase heading={page.proofHeading} intro={page.proofIntro} proof={proof as [ResolvedProof, ...ResolvedProof[]]} />
            )}

            <FaqList faqs={page.faqs} />

            <LinkList id="related-pages-heading" eyebrow="Keep exploring" heading={isGuide ? "Related services" : "Related pages"} links={page.related} />

            <section className="service-cta" aria-labelledby="service-cta-heading">
              <p className="eyebrow">A conversation</p>
              <h2 id="service-cta-heading">{isGuide ? "A price for your project." : "Let’s talk about your website."}</h2>
              <p>Share your goals and the essentials. We’ll suggest a starting scope.</p>
              <div className="content-actions">
                <Link className="button button-primary" href={contactHref}>{page.ctaLabel} <ArrowIcon /></Link>
                <Link className="button button-ghost" href="/work">View Our Work</Link>
              </div>
            </section>
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(pageSchema(page))} />
        </main>
      </PageTransition>
      <SiteFooter currentYear={currentSydneyYear()} home />
    </>
  );
}
