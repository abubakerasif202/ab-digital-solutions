import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowIcon } from "../../icons";
import { projects } from "../../project-data";
import { siteConfig } from "../../site-config";
import { Reveal } from "../motion/Reveal";
import founderPortrait from "./founder-portrait.png";

const values = [
  ["Clear communication", "Simple advice and transparent decisions."],
  ["Reliable delivery", "A professional process from brief to launch."],
  ["Results-focused work", "Design choices connected to business goals."],
] as const;

interface StudioAboutProps {
  /** Section anchor, e.g. "about" on the homepage. */
  id?: string;
  /** Optional editorial number for a standalone page. */
  index?: string;
  /** Homepage chapter eyebrow, rendered instead of the standalone label. */
  eyebrow?: ReactNode;
  headingAs?: "h1" | "h2";
  headingId?: string;
  /** Adds a route link to the full About page (used on the homepage). */
  showStudioLink?: boolean;
}

/**
 * The founder introduction, shared by the homepage and /about.
 */
export function StudioAbout({
  id,
  index,
  eyebrow,
  headingAs: Heading = "h2",
  headingId = "about-heading",
  showStudioLink = false,
}: StudioAboutProps) {
  return (
    <section className="studio-about" id={id} aria-labelledby={headingId}>
      <div className="studio-shell studio-split">
        <Reveal as="div" className="studio-about-plate-wrap" variant="mask">
          <figure className="studio-about-plate">
            <div className="studio-plate studio-founder-portrait">
              <Image
                src={founderPortrait}
                alt="Abubakar Asif in a black suit"
                sizes="(max-width: 860px) calc(100vw - 32px), (max-width: 1300px) 40vw, 500px"
              />
            </div>
            <figcaption className="studio-plate-caption">
              <span>Founder &amp; Lead Developer</span>
              <span>Sydney, Australia</span>
            </figcaption>
          </figure>
        </Reveal>

        <div className="studio-about-copy">
          {eyebrow ?? (
            <Reveal as="p" className={index ? "eyebrow section-index" : "eyebrow"} variant="fade-up">
              {index && <><span className="section-index-num">{index}</span><span className="micro-rule" aria-hidden="true" /></>}About AB
            </Reveal>
          )}
          <Heading id={headingId} className="studio-display">
            Founder-led. Real expertise. <em>Real projects.</em>
          </Heading>
          <Reveal as="p" className="studio-lead" variant="blur" delay={80}>
            Abubakar Asif is the founder and lead developer at AB Web Studio. Based in Sydney, he designs and builds websites, online stores and business systems for clients across Australia.
          </Reveal>
          <Reveal as="p" className="studio-body" variant="blur" delay={140}>
            His approach starts with the business behind the brief: who you need to reach, what customers need to know and which tasks technology can make easier. The goal is a site that makes it easier to enquire, book or buy, and is straightforward to run.
          </Reveal>

          <Reveal as="dl" className="studio-facts studio-plate" variant="fade-up" delay={120}>
            <div>
              <dt>Founder &amp; Lead Developer</dt>
              <dd>Abubakar Asif</dd>
            </div>
            <div>
              <dt>Working Australia-wide</dt>
              <dd>{siteConfig.location}</dd>
            </div>
            <div>
              <dt>Project case studies</dt>
              <dd className="studio-facts-count">{projects.length}</dd>
            </div>
          </Reveal>

          <Reveal as="dl" className="studio-values" variant="fade-up" delay={180}>
            {values.map(([term, detail]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </Reveal>

          <div className="content-actions">
            <a className="studio-text-link" href={`mailto:${siteConfig.email}`}>Email the studio <ArrowIcon /></a>
            <a className="studio-text-link" href={`tel:${siteConfig.phoneInternational}`}>Call {siteConfig.phoneDisplay}</a>
            <a className="studio-text-link" href={`https://wa.me/${siteConfig.phoneInternational.slice(1)}`}>WhatsApp the studio</a>
          </div>

          {showStudioLink && (
            <Link className="studio-text-link" href="/about">
              More about AB Web Studio <ArrowIcon />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
