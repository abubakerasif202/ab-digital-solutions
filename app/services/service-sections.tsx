import Link from "next/link";
import { ArrowIcon } from "../icons";
import { ProjectArtwork } from "../project-artwork";
import { findProject, projectDisplayDomain, type Project } from "../project-data";
import type { ServiceFaq, ServiceProof } from "./service-data";

export type ResolvedProof = { project: Project; role: string };

/** Resolves portfolio proof entries, failing the build when a slug is not in the portfolio registry. */
export function resolveProof(owner: string, proof: readonly ServiceProof[]): ResolvedProof[] {
  return proof.map(({ slug, role }) => {
    const project = findProject(slug);
    if (!project) throw new Error(`${owner}: unknown project "${slug}"`);
    return { project, role };
  });
}

type ShowcaseProps = {
  heading: string;
  intro: string;
  proof: readonly [ResolvedProof, ...ResolvedProof[]];
};

/** Primary case study plus supporting projects, shared by service and landing pages. */
export function ProofShowcase({ heading, intro, proof }: ShowcaseProps) {
  const [primary, ...supporting] = proof;
  const featured = primary.project;
  return (
    <section className="service-showcase cinema-service-evidence" aria-labelledby="work-proof-heading">
      <div className="service-section-heading">
        <p className="eyebrow">Relevant project experience</p>
        <h2 id="work-proof-heading">{heading}</h2>
        <p>{intro}</p>
      </div>
      <Link className="service-project" href={`/work/${featured.slug}`}>
        <div className="service-project-image">
          <ProjectArtwork project={featured} sizes="(max-width: 900px) 92vw, (max-width: 1440px) 52vw, 700px" />
          <span>View Case Study <ArrowIcon direction="right" /></span>
        </div>
        <div>
          <p>{primary.role}</p>
          <h3>{featured.name}</h3>
          <span>{featured.description}</span>
        </div>
      </Link>
      {supporting.length > 0 && (
        <ul className="service-project-supporting" aria-label="More project experience">
          {supporting.map(({ project, role }) => (
            <li key={project.slug}>
              <Link href={`/work/${project.slug}`}>
                <span className="service-project-supporting-image">
                  <ProjectArtwork project={project} sizes="(max-width: 900px) 92vw, 380px" />
                </span>
                <span className="service-project-supporting-copy">
                  <small>{role}</small>
                  <strong>{project.name}</strong>
                  <span>{projectDisplayDomain(project)} <ArrowIcon direction="right" /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function FaqList({ faqs }: { faqs: readonly ServiceFaq[] }) {
  return (
    <section className="service-faq" aria-labelledby="service-faq-heading">
      <div className="service-section-heading">
        <p className="eyebrow">Useful details</p>
        <h2 id="service-faq-heading">Frequently asked questions</h2>
      </div>
      <div>
        {faqs.map(({ question, answer }) => (
          <details key={question}>
            <summary>{question}<span aria-hidden="true">+</span></summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function faqSchema(faqs: readonly ServiceFaq[]) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

/** Descriptive link list in the related-services style. */
export function LinkList({ id, eyebrow, heading, links }: { id: string; eyebrow: string; heading: string; links: readonly { href: string; label: string }[] }) {
  return (
    <section className="related-services" aria-labelledby={id}>
      <div className="service-section-heading">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id}>{heading}</h2>
      </div>
      <div>
        {links.map(({ href, label }) => (
          <Link href={href} key={href}>
            <span>{label}</span><ArrowIcon />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function jsonLd(schema: object) {
  return { __html: JSON.stringify(schema).replace(/</g, "\\u003c") };
}
