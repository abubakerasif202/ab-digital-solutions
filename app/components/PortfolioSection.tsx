import Link from "next/link";
import { SectionEyebrow } from "./SectionEyebrow";
import { Reveal } from "./motion/Reveal";
import { ArrowIcon } from "../icons";
import { buyerGoals, findProject, projects, projectsForGoal } from "../project-data";
import { ProjectArtwork, projectArtworkRatio } from "../project-artwork";

const featured: readonly { slug: string; category: string }[] = [
  { slug: "mrk-removals-adelaide", category: "Quote enquiries" },
  { slug: "on-call-trailers", category: "Booking journeys" },
  { slug: "247-inventory-system", category: "Internal software" },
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
          <div className="folio-heading">
            <SectionEyebrow section="work" />
            <h2 id="work-heading">Selected <em>work.</em></h2>
            <p className="content-lead">Outcomes across quote-led websites, booking platforms, e-commerce catalogues and internal business systems.</p>
          </div>
          <Link className="text-link" href="/work" prefetch={false}>Explore all {projects.length} projects <ArrowIcon /></Link>
        </header>

        <nav className="home-work-goals" aria-label="Browse portfolio by goal">
          <span className="home-work-goals-label">By goal</span>
          <ul role="list">
            {buyerGoals.map((goal) => {
              const count = projectsForGoal(goal.id).length;
              return (
                <li key={goal.id}>
                  <Link href={`/work?goal=${goal.id}`} prefetch={false}>
                    <span>{goal.label}</span>
                    <small>{count}</small>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <ul className="home-work-grid folio-grid" role="list">
          {featured.map(({ slug, category }, index) => {
            const project = findProject(slug);
            if (!project) throw new Error(`Unknown featured project: ${slug}`);
            const outcome = project.buyerOutcome;
            return (
              <li key={slug} className="home-work-card">
                <Reveal>
                  <Link className="home-work-card-link" href={`/work/${project.slug}`} prefetch={false} aria-labelledby={`selected-${slug} selected-action-${slug}`}>
                    <div className="home-work-image" style={{ aspectRatio: projectArtworkRatio(project) }}>
                      <ProjectArtwork project={project} sizes={`(max-width: 720px) 90vw, ${index === 0 ? "55vw" : index < 3 ? "44vw" : "22vw"}`} />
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
