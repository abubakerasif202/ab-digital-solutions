import Link from "next/link";
import { SectionEyebrow } from "./SectionEyebrow";
import { ArrowIcon } from "../icons";
import { projects, type Project } from "../project-data";
import { ProjectArtwork } from "../project-artwork";

type Outcome = { problem: string; built: string; result: string };
type FeaturedWork = { slug: string; category: string; outcome?: Outcome };

// The first three show three different outcomes: quote enquiries, booking journeys and internal software.
const featured: readonly FeaturedWork[] = [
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
    <section className="home-work" id="work" aria-labelledby="work-heading" tabIndex={-1}>
      <div className="cinema-shell">
        <header className="home-work-head">
          <div><SectionEyebrow section="work" /><h2 id="work-heading">Selected work</h2></div>
          <Link className="cinema-link" href="/work" prefetch={false}>Explore all {projects.length} projects <ArrowIcon /></Link>
        </header>
        <div className="home-work-scroll" role="group" aria-labelledby="work-heading">
          <ul className="home-work-grid" role="list">
            {featured.map(({ slug, category, outcome }, index) => {
              const project: Project | undefined = projects.find((item) => item.slug === slug);
              if (!project) throw new Error(`Unknown featured project: ${slug}`);
              const title = project.titleName ?? project.name;
              return (
                <li key={slug} className="home-work-card">
                  <article>
                    <Link className="home-work-card-link" href={`/work/${project.slug}`} prefetch={false} aria-labelledby={`featured-${slug}-title featured-${slug}-action`}>
                      <div className="home-work-image">
                        <ProjectArtwork project={project} sizes={index === 0
                          ? "(max-width: 767px) 77vw, (max-width: 1660px) 55vw, 912px"
                          : "(max-width: 767px) 77vw, (max-width: 1660px) 31vw, 495px"} />
                      </div>
                      <div className="home-work-copy">
                        <p className="cinema-label">{category}</p>
                        <h3 id={`featured-${slug}-title`}>{title}</h3>
                        <p>{outcome ? `${outcome.problem} ${outcome.built} ${outcome.result}` : project.description}</p>
                        <span className="cinema-link" id={`featured-${slug}-action`}>View case study <ArrowIcon /></span>
                      </div>
                    </Link>
                  </article>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
