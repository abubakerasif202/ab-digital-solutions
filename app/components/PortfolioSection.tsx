import type { CSSProperties } from "react";
import Link from "next/link";
import { SectionEyebrow } from "./SectionEyebrow";
import { Reveal } from "./motion/Reveal";
import { ArrowIcon } from "../icons";
import { buyerGoals, findProject, projects, projectsForGoal } from "../project-data";
import { ProjectArtwork, projectArtworkRatio } from "../project-artwork";

const featured: readonly { slug: string; category: string }[] = [
  { slug: "milestone-renovate", category: "Construction & planning" },
  { slug: "247-inventory-system", category: "Internal software" },
  { slug: "on-call-trailers", category: "Booking & fleet" },
  { slug: "hf-removals-adelaide", category: "Moving rates & bookings" },
  { slug: "wild-pest-solutions", category: "Regional services" },
  { slug: "fresh-stop", category: "Grocery & wholesale" },
  { slug: "mrk-removals-adelaide", category: "Removals & quotes" },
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
          <div className="home-work-goals-head">
            <span className="home-work-goals-label">By goal</span>
            <span className="home-work-goals-note">Projects can span multiple goals across all {projects.length} builds.</span>
          </div>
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
            const lead = index < 3;
            const outcome = lead && project.buyerOutcome;
            return (
              <li key={slug} className="home-work-card">
                <Reveal>
                  <Link className="home-work-card-link" href={`/work/${project.slug}`} prefetch={false} aria-labelledby={`selected-${slug} selected-action-${slug}`}>
                    <div className="work-frame">
                      {lead && <span className="work-chrome" aria-hidden="true">AB / {project.titleName ?? project.name}</span>}
                      <div
                        className="home-work-image"
                        style={{
                          aspectRatio: lead ? projectArtworkRatio(project) : "16 / 10",
                          "--artwork-ratio": projectArtworkRatio(project),
                        } as CSSProperties}
                      >
                        <ProjectArtwork project={project} sizes={lead
                          ? "(max-width: 860px) 90vw, min(52vw, 900px)"
                          : "(max-width: 720px) 90vw, min(44vw, 750px)"} />
                        <span className="folio-work-open" aria-hidden="true"><ArrowIcon /></span>
                      </div>
                    </div>
                    <div className="home-work-caption">
                      <div>
                        <p className="eyebrow">
                          <span aria-hidden="true">{`${String(index + 1).padStart(2, "0")} / `}</span>
                          {category}
                        </p>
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
