import Link from "next/link";
import { SectionEyebrow } from "./SectionEyebrow";
import { Reveal } from "./motion/Reveal";
import { ArrowIcon } from "../icons";
import { findProject, projects } from "../project-data";
import { ProjectArtwork, projectArtworkRatio } from "../project-artwork";

const featured: readonly { slug: string; category: string; outcome?: { problem: string; built: string; result: string } }[] = [
  {
    slug: "mrk-removals-adelaide",
    category: "Quote enquiries",
    outcome: {
      problem: "Customers needed a faster way to reach MRK.",
      built: "We built a mobile-friendly removals website.",
      result: "Customers can request a quote or call from the first screen.",
    },
  },
  {
    slug: "on-call-trailers",
    category: "Booking journeys",
    outcome: {
      problem: "Hirers needed to choose the right trailer.",
      built: "We built a fleet comparison and towing guide.",
      result: "Customers can compare trailers and follow a direct booking link.",
    },
  },
  {
    slug: "247-inventory-system",
    category: "Internal software",
    outcome: {
      problem: "The team needed one place for stock and sales.",
      built: "We built a system with role-based access.",
      result: "Staff can manage inventory, quotes, invoices and receivables together.",
    },
  },
  { slug: "wild-pest-solutions", category: "Regional services" },
  { slug: "pept-up-labs", category: "E-commerce catalogue" },
  { slug: "hf-removals-adelaide", category: "Removals & logistics" },
  { slug: "zq-removals", category: "Local service website" },
];

export function PortfolioSection() {
  return (
    <section className="home-work paper folio-section" id="work" aria-labelledby="work-heading" tabIndex={-1}>
      <div className="container">
        <header className="folio-chapter-head">
          <div className="folio-heading"><SectionEyebrow section="work" /><h2 id="work-heading">Selected <em>work.</em></h2></div>
          <Link className="text-link" href="/work" prefetch={false}>Explore all {projects.length} projects <ArrowIcon /></Link>
        </header>
        <ul className="home-work-grid folio-grid" role="list">
          {featured.map(({ slug, category, outcome }, index) => {
            const project = findProject(slug);
            if (!project) throw new Error(`Unknown featured project: ${slug}`);
            return (
              <li key={slug} className="home-work-card">
                <Reveal>
                  <Link className="home-work-card-link" href={`/work/${project.slug}`} prefetch={false} aria-labelledby={`selected-${slug} selected-action-${slug}`}>
                    <div className="home-work-image" style={{ aspectRatio: projectArtworkRatio(project) }}>
                      <ProjectArtwork project={project} sizes={`(max-width: 720px) 90vw, ${index === 0 || index === 3 ? "55vw" : "32vw"}`} />
                      <span className="folio-work-open" aria-hidden="true"><ArrowIcon /></span>
                    </div>
                    <div className="home-work-caption">
                      <span className="folio-index" aria-hidden="true">0{index + 1}</span>
                      <div>
                        <p className="eyebrow">{category}</p>
                        <h3 id={`selected-${slug}`}>{project.titleName ?? project.name}</h3>
                        {outcome && <p className="home-work-outcome">{outcome.problem} {outcome.built} {outcome.result}</p>}
                        <span className="home-work-action" id={`selected-action-${slug}`}>View case study</span>
                      </div>
                      <ArrowIcon />
                    </div>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
