import Link from "next/link";
import { SectionEyebrow } from "./SectionEyebrow";
import { ArrowIcon } from "../icons";
import { projects, type Project } from "../project-data";
import { ProjectArtwork } from "../project-artwork";

/** Problem, then what was built, then what people can now do. Drawn from each project's case study; no unmeasured results. */
type Outcome = { problem: string; built: string; now: string; nowLabel: string };

type FeaturedWork = { slug: string; category: string; description?: string; outcome?: Outcome };

// The first three show three different outcomes: quote enquiries, booking journeys and internal software.
const featured: readonly FeaturedWork[] = [
  {
    slug: "mrk-removals-adelaide",
    category: "Quote enquiries",
    outcome: {
      problem: "Adelaide customers needed to see which moves MRK handles and reach the owner quickly from a phone.",
      built: "A removals website covering house, apartment and office moves, a four-step move explainer and a quote request form.",
      nowLabel: "Customers can now",
      now: "Request a quote, or call with one tap, from the first screen.",
    },
  },
  {
    slug: "on-call-trailers",
    category: "Booking journeys",
    outcome: {
      problem: "Hirers needed to compare trailer sizes, payloads and towing weights before choosing.",
      built: "Fleet cards, a side-by-side comparison table and a towing checklist for a Sydney trailer hire business.",
      nowLabel: "Customers can now",
      now: "Pick the right trailer and follow a direct booking link, with a separate enquiry path for the car trailer.",
    },
  },
  {
    slug: "247-inventory-system",
    category: "Internal software",
    outcome: {
      problem: "24/7 Truck Tyre Services needed stock, purchasing, sales and finance records in one secure place.",
      built: "A role-protected business system for stock control, transfers, purchasing, point of sale, quotes and invoices.",
      nowLabel: "Staff can now",
      now: "Manage stock, quotes, invoices and receivables from one interface.",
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
            {featured.map(({ slug, category, description, outcome }, index) => {
              const project: Project | undefined = projects.find((item) => item.slug === slug);
              if (!project) throw new Error(`Unknown featured project: ${slug}`);
              const title = project.titleName ?? project.name;
              return (
                <li key={slug} className={`home-work-card${outcome ? " home-work-card--outcome" : ""}`}>
                  <article>
                    <Link className="home-work-card-link" href={`/work/${project.slug}`} prefetch={false}>
                      <div className="home-work-image">
                        <ProjectArtwork project={project} sizes={index === 0
                          ? "(max-width: 767px) 77vw, (max-width: 1660px) 55vw, 912px"
                          : "(max-width: 767px) 77vw, (max-width: 1660px) 31vw, 495px"} />
                      </div>
                      <div className="home-work-copy">
                        <p className="cinema-label">{category}</p>
                        <h3>{title}</h3>
                        {outcome ? (
                          <dl className="home-work-outcome">
                            <div><dt>The problem</dt><dd>{outcome.problem}</dd></div>
                            <div><dt>What we built</dt><dd>{outcome.built}</dd></div>
                            <div><dt>{outcome.nowLabel}</dt><dd>{outcome.now}</dd></div>
                          </dl>
                        ) : (
                          <p>{description ?? project.description}</p>
                        )}
                        <span className="cinema-link">View case study <ArrowIcon /></span>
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
