import type { CSSProperties } from "react";
import Link from "next/link";
import { SectionEyebrow } from "./SectionEyebrow";
import { ArrowIcon } from "../icons";
import { buyerGoals, findProject, projects, projectsForGoal } from "../project-data";
import { ProjectArtwork, projectArtworkRatio } from "../project-artwork";

const featured: readonly { slug: string; industry: string }[] = [
  { slug: "mrk-removals-adelaide", industry: "Removals & Local Services" },
  { slug: "fresh-stop", industry: "Grocery & Fresh Produce" },
  { slug: "adelaide-wholesale-tyres", industry: "Wholesale E-Commerce & Automotive" },
  { slug: "on-call-trailers", industry: "Equipment & Trailer Hire" },
  { slug: "247-inventory-system", industry: "Custom Business Software" },
  { slug: "milestone-renovate", industry: "Property & Construction" },
];

export function PortfolioSection() {
  return (
    <section
      className="home-work band-white folio-section"
      id="work"
      data-scene="work"
      aria-labelledby="work-heading"
      data-track-view="portfolio_section"
      tabIndex={-1}
    >
      <span className="scene-grain" aria-hidden="true" />
      <div className="container">
        <header className="folio-chapter-head">
          <div className="folio-heading">
            <SectionEyebrow section="work" />
            <h2 id="work-heading" data-animate="heading">Featured client <em>work.</em></h2>
            <p className="content-lead">
              Real websites, online catalogues, booking flows and business systems built for Australian businesses.
            </p>
          </div>
          <Link className="text-link" href="/work" prefetch={false}>
            Explore all {projects.length} projects <ArrowIcon direction="right" />
          </Link>
        </header>

        <nav className="home-work-goals" aria-label="Browse portfolio by goal">
          <ul role="list">
            <li>
              <Link href="/work" prefetch={false} className="goal-pill">
                <span>All projects</span>
                <small>{projects.length}</small>
              </Link>
            </li>
            {buyerGoals.map((goal) => {
              const count = projectsForGoal(goal.id).length;
              return (
                <li key={goal.id}>
                  <Link href={`/work?goal=${goal.id}`} prefetch={false} className="goal-pill">
                    <span>{goal.label}</span>
                    <small>{count}</small>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <ul className="home-work-grid" role="list" aria-label="Featured client projects">
          {featured.map(({ slug, industry }, index) => {
            const project = findProject(slug);
            if (!project) throw new Error(`Unknown featured project: ${slug}`);
            const challenge = project.buyerOutcome?.problem ?? project.challenge ?? project.overview;
            const built = project.buyerOutcome?.built ?? project.description;
            const outcome = project.buyerOutcome?.result ?? project.enquiryWorkflow ?? project.keyFeatures[0];
            const showVisit = project.destination !== "unavailable";

            return (
              <li key={slug} className="home-work-card">
                <article
                  className="project-card"
                  data-tilt
                  data-scene-item="work-card"
                  data-animate="work-card"
                  style={{ "--stagger": index } as CSSProperties}
                >
                  <Link
                    className="project-card-media"
                    href={`/work/${project.slug}`}
                    prefetch={false}
                    aria-hidden="true"
                    tabIndex={-1}
                  >
                    <div className="home-work-image" style={{ aspectRatio: projectArtworkRatio(project) }}>
                      <ProjectArtwork
                        project={project}
                        sizes="(max-width: 680px) 92vw, (max-width: 1350px) 46vw, 620px"
                      />
                    </div>
                  </Link>
                  <div className="project-card-body">
                    <p className="project-card-sector">{industry}</p>
                    <h3 id={`selected-${slug}`}>
                      <Link href={`/work/${project.slug}`} prefetch={false}>
                        {project.titleName ?? project.name}
                      </Link>
                    </h3>
                    <dl className="project-card-details">
                      <div className="project-card-detail--extra">
                        <dt>Challenge</dt>
                        <dd>{challenge}</dd>
                      </div>
                      <div className="project-card-detail--extra">
                        <dt>What was built</dt>
                        <dd>{built}</dd>
                      </div>
                      <div className="project-card-detail--outcome">
                        <dt>Delivered</dt>
                        <dd>{outcome}</dd>
                      </div>
                    </dl>
                    <div className="project-card-actions">
                      <Link
                        className="project-action-primary"
                        href={`/work/${project.slug}`}
                        prefetch={false}
                      >
                        View project <ArrowIcon direction="right" />
                      </Link>
                      {showVisit && (
                        <a
                          className="project-action-secondary"
                          href={project.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Visit website <ArrowIcon />
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>

        <div className="home-work-more">
          <Link className="button button-ghost" href="/work" prefetch={false}>
            Explore all {projects.length} projects <ArrowIcon direction="right" />
          </Link>
        </div>
      </div>
    </section>
  );
}
