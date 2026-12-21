import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowIcon } from "../../icons";
import { projects } from "../../project-data";
import { siteConfig } from "../../site-config";
import { Reveal } from "../motion/Reveal";
import founderPortrait from "./founder-portrait.png";
import "../../styles/folio-about.css";

interface StudioAboutProps {
  id?: string;
  eyebrow?: ReactNode;
  headingAs?: "h1" | "h2";
  showStudioLink?: boolean;
}

export function StudioAbout({ id, eyebrow, headingAs: Heading = "h2", showStudioLink = false }: StudioAboutProps) {
  const standalone = Heading === "h1";
  return (
    <section className={`studio-about folio-section ${standalone ? "studio-about--intro folio-grain" : "paper"}`} id={id} aria-labelledby="about-heading">
      <div className="container studio-split folio-grid">
        <div className={standalone ? "studio-about-copy folio-heading folio-arrival" : "studio-about-copy folio-heading"}>
          {eyebrow ?? <p className="eyebrow folio-chapter">The studio / Sydney</p>}
          <Heading id="about-heading">{standalone ? <>Independent Sydney <em>web studio.</em></> : <>Behind <em>the work.</em></>}</Heading>
          <div className="studio-founder-name"><p>Abubakar Asif</p><span className="eyebrow">Founder &amp; Lead Developer</span></div>
          <p className="content-lead">From Sydney, Abubakar designs and builds websites, online stores and business systems for Australian businesses.</p>
          <p className="studio-about-detail">The work starts with the business behind the brief: who needs to find it, what they need to do, and where a better tool would make the day easier.</p>
          {standalone && (
            <p className="studio-about-detail">
              Every project is scoped, engineered and reviewed directly with the founder using Next.js, TypeScript, technical SEO foundations and PostgreSQL-backed workflows where custom systems are needed.
            </p>
          )}
          <dl className="folio-founder-facts">
            <div><dt>Based in</dt><dd>{siteConfig.location}</dd></div>
            <div><dt>Project case studies</dt><dd>{projects.length}</dd></div>
          </dl>
          {showStudioLink ? <Link className="text-link" href="/about" prefetch={false}>Meet the studio <ArrowIcon /></Link> : (
            <div className="content-actions">
              <a className="button button-primary" href={`mailto:${siteConfig.email}`}>Email the studio <ArrowIcon /></a>
              <a className="text-link" href={`tel:${siteConfig.phoneInternational}`}>Call {siteConfig.phoneDisplay}</a>
              <a className="text-link" href={siteConfig.social.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn <ArrowIcon /><span className="sr-only"> (opens in a new tab)</span></a>
              <a className="text-link" href={siteConfig.social.github} target="_blank" rel="noopener noreferrer">GitHub <ArrowIcon /><span className="sr-only"> (opens in a new tab)</span></a>
            </div>
          )}
        </div>
        <Reveal className="studio-about-plate-wrap">
          <figure className="studio-about-plate">
            <div className="studio-founder-portrait"><Image src={founderPortrait} alt="Abubakar Asif in a black suit — Founder and Lead Developer at AB Web Studio, Sydney" sizes="(max-width: 720px) 88vw, 36vw" preload={standalone} /></div>
            <figcaption><span>AB Web Studio</span><span>Sydney, NSW</span></figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
