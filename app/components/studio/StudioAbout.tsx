import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowIcon } from "../../icons";
import { projects } from "../../project-data";
import { siteConfig } from "../../site-config";
import founderPortrait from "./founder-portrait.png";
import "../../styles/folio-about.css";

interface StudioAboutProps {
  id?: string;
  eyebrow?: ReactNode;
  headingAs?: "h1" | "h2";
  showStudioLink?: boolean;
  /** Replaces the portrait plate (homepage workspace illustration). */
  art?: ReactNode;
}

export function StudioAbout({ id, eyebrow, headingAs: Heading = "h2", showStudioLink = false, art }: StudioAboutProps) {
  const standalone = Heading === "h1";
  return (
    <section
      className={`studio-about folio-section ${standalone ? "studio-about--intro band-white" : "band-alt"}`}
      id={id}
      data-scene="about"
      aria-labelledby="about-heading"
    >
      <div className="container studio-split">
        <div className="studio-about-copy folio-heading">
          {eyebrow ?? <p className="eyebrow folio-chapter">Meet the developer</p>}
          <Heading id="about-heading" data-animate={standalone ? undefined : "heading"}>
            {standalone ? <>Independent Sydney <em>web studio.</em></> : <>Work directly with <em>your developer.</em></>}
          </Heading>
          <div className="studio-founder-name">
            <p>Abubakar Asif</p>
            <span className="eyebrow">Founder &amp; Lead Developer</span>
          </div>
          <p className="content-lead">
            I’m Abubakar, an independent web developer based in Sydney helping Australian businesses build websites, online stores and custom software that bring in genuine enquiries.
          </p>
          <p className="studio-about-detail">
            Every project starts with the business behind the brief: who needs to find you, what makes them pick up the phone or ask for a quote, and where a simpler tool can save your team time.
          </p>
          {standalone && (
            <p className="studio-about-detail">
              Every project is scoped, engineered and reviewed directly with the founder using Next.js, TypeScript, technical SEO foundations and PostgreSQL-backed workflows where custom systems are needed.
            </p>
          )}
          <dl className="folio-founder-facts">
            <div><dt>Based in</dt><dd>{siteConfig.location}</dd></div>
            <div><dt>Service area</dt><dd>Australia-wide</dd></div>
            <div><dt>Published case studies</dt><dd>{projects.length}</dd></div>
          </dl>
          {showStudioLink ? (
            <div className="content-actions">
              <Link className="button button-primary" href="/studio" prefetch={false}>
                Enter Virtual Studio <ArrowIcon />
              </Link>
              <Link className="text-link" href="/about" prefetch={false}>
                More about AB Web Studio <ArrowIcon direction="right" />
              </Link>
            </div>
          ) : (
            <div className="content-actions">
              <a className="button button-primary" href={`mailto:${siteConfig.email}`}>
                Email me directly <ArrowIcon direction="right" />
              </a>
              <a className="button button-ghost" href={`tel:${siteConfig.phoneInternational}`}>
                Call {siteConfig.phoneDisplay}
              </a>
              <a className="text-link" href={siteConfig.social.linkedin} target="_blank" rel="noopener noreferrer">
                LinkedIn <ArrowIcon /><span className="sr-only"> (opens in a new tab)</span>
              </a>
              <a className="text-link" href={siteConfig.social.github} target="_blank" rel="noopener noreferrer">
                GitHub <ArrowIcon /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          )}
        </div>
        {art ?? <div className="studio-about-plate-wrap">
          <figure className="studio-about-plate" data-animate={standalone ? undefined : "portrait"}>
            <div className="studio-founder-portrait">
              <Image
                src={founderPortrait}
                alt="Abubakar Asif — Founder and Lead Developer at AB Web Studio, Sydney"
                sizes="(max-width: 720px) 92vw, 36vw"
                preload={standalone}
              />
            </div>
            <figcaption>
              <span>Abubakar Asif · AB Web Studio</span>
              <span>Sydney, NSW</span>
            </figcaption>
          </figure>
        </div>}
      </div>
    </section>
  );
}
