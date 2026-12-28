"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { ProjectArtwork, projectArtworkRatio } from "../project-artwork";
import {
  buyerGoals,
  formatCategory,
  isSoftwareProject,
  projectDestinationLabel,
  projectDisplayDomain,
  projects,
  projectsForGoal,
  sectors,
  type BuyerGoalId,
  type Project,
} from "../project-data";
import { ArrowIcon } from "../icons";

const ALL_SECTORS = "All work";

/* One filter is active at a time (a goal, an industry, or an unmatched query for empty-state clarity). */
type Filter = { sector: string } | { goal: BuyerGoalId } | { unknown: string };

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => void;
};

interface CardMotionStyle extends CSSProperties {
  viewTransitionName?: string;
}

type BlockType = "feature" | "split" | "split-reverse" | "pair" | "system";
type Block = { type: BlockType; items: Project[] };

function composeBlocks(list: readonly Project[]): Block[] {
  if (list.length === 0) return [];
  const blocks: Block[] = [{ type: "feature", items: [list[0]] }];
  const rhythm: BlockType[] = ["split", "pair", "split-reverse", "pair"];
  let step = 0;
  for (let i = 1; i < list.length;) {
    const project = list[i];
    if (isSoftwareProject(project)) {
      blocks.push({ type: "system", items: [project] });
      i += 1;
      continue;
    }
    const type = rhythm[step % rhythm.length];
    step += 1;
    const partner = list[i + 1];
    if (type === "pair" && partner && !isSoftwareProject(partner)) {
      blocks.push({ type, items: [project, partner] });
      i += 2;
    } else {
      blocks.push({ type: type === "pair" ? "split" : type, items: [project] });
      i += 1;
    }
  }
  return blocks;
}

function readFilterFromLocation(): Filter {
  const params = new URLSearchParams(window.location.search);
  const requestedGoal = params.get("goal");
  const requestedIndustry = params.get("industry");
  if (requestedGoal) {
    const goal = buyerGoals.find(({ id }) => id === requestedGoal);
    return goal ? { goal: goal.id } : { unknown: requestedGoal };
  }
  if (requestedIndustry) {
    const sector = sectors.find((item) => item === requestedIndustry);
    return sector ? { sector } : { unknown: requestedIndustry };
  }
  return { sector: ALL_SECTORS };
}

export function WorkIndexBody() {
  const [filter, setFilter] = useState<Filter>({ sector: ALL_SECTORS });
  const [expanded, setExpanded] = useState(false);
  const filterBar = useRef<HTMLDivElement>(null);
  const filters = [ALL_SECTORS, ...sectors];
  const activeSector = "sector" in filter ? filter.sector : null;
  const activeGoal = "goal" in filter ? filter.goal : null;
  const isDefault = activeSector === ALL_SECTORS;

  const visibleProjects: readonly Project[] = "unknown" in filter
    ? []
    : "goal" in filter
      ? projectsForGoal(filter.goal)
      : filter.sector === ALL_SECTORS
        ? projects
        : projects.filter((project) => project.sector === filter.sector);

  const selection = "unknown" in filter
    ? `No matches for “${filter.unknown}”`
    : activeSector ?? buyerGoals.find(({ id }) => id === activeGoal)?.label;
  const blocks = composeBlocks(visibleProjects);

  // Sync filter on initial URL load and whenever browser Back/Forward fires popstate.
  useEffect(() => {
    const applyFromUrl = () => {
      const next = readFilterFromLocation();
      setFilter(next);
    };
    const frame = window.requestAnimationFrame(() => {
      const next = readFilterFromLocation();
      if (!("sector" in next && next.sector === ALL_SECTORS)) {
        setFilter(next);
        filterBar.current?.scrollIntoView({ block: "start" });
      }
    });
    window.addEventListener("popstate", applyFromUrl);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("popstate", applyFromUrl);
    };
  }, []);

  const handleFilterChange = (nextFilter: Filter) => {
    const url = new URL(window.location.href);
    if ("goal" in nextFilter) url.searchParams.set("goal", nextFilter.goal);
    else url.searchParams.delete("goal");
    if ("sector" in nextFilter && nextFilter.sector !== ALL_SECTORS) {
      url.searchParams.set("industry", nextFilter.sector);
    } else {
      url.searchParams.delete("industry");
    }
    if (url.href !== window.location.href) {
      window.history.pushState(null, "", url.href);
    }
    const doc = document as ViewTransitionDocument;
    if (typeof doc.startViewTransition === "function"
      && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      doc.startViewTransition(() => flushSync(() => setFilter(nextFilter)));
    } else {
      setFilter(nextFilter);
    }
  };

  return (
    <>
      <section className="work-index-hero gr-wi-hero band-white folio-arrival" data-track-view="portfolio_index">
        <div className="container gr-wi-hero-inner">
          <p className="eyebrow folio-chapter">The portfolio</p>
          <div className="gr-wi-hero-row">
            <h1>Web design &amp; software <em>portfolio.</em></h1>
            <div className="gr-wi-hero-count" aria-hidden="true">
              <span className="gr-number">{String(projects.length).padStart(2, "0")}</span>
            </div>
          </div>
          <div className="gr-wi-hero-copy">
            <p className="content-lead">
              Websites, online catalogues, booking flows and business systems built for Australian businesses. Filter by goal or industry to see relevant work.
            </p>
            <p className="eyebrow work-index-count">{projects.length} projects · The complete collection</p>
          </div>
        </div>
      </section>

      <div className="gr-wi-filter-bar band-alt" ref={filterBar} data-expanded={expanded}>
        <div className="container work-filter-summary" tabIndex={-1}>
          <p aria-live="polite" aria-atomic="true">
            <strong>{visibleProjects.length} of {projects.length}</strong> · {selection}
          </p>
          {!isDefault && (
            <button type="button" onClick={() => {
              filterBar.current?.querySelector<HTMLDivElement>(".work-filter-summary")?.focus();
              handleFilterChange({ sector: ALL_SECTORS });
            }}>Clear filter</button>
          )}
          <button type="button" className="work-filter-toggle" aria-expanded={expanded}
            aria-controls="work-goals work-industries" onClick={() => setExpanded(!expanded)}>
            {expanded ? "Collapse filters" : "Show all filters"}
          </button>
        </div>
        <div id="work-goals" className="container work-index-filters work-index-filters--goals" role="group" aria-label="Filter by goal">
          <span className="work-index-filter-name" aria-hidden="true">By goal</span>
          <button
            type="button"
            className={`work-index-filter${isDefault ? " is-active" : ""}`}
            aria-pressed={isDefault}
            onClick={() => handleFilterChange({ sector: ALL_SECTORS })}
          >
            All projects <small aria-hidden="true">{projects.length}</small>
          </button>
          {buyerGoals.map((goal) => {
            const isActive = goal.id === activeGoal;
            return (
              <button
                key={goal.id}
                type="button"
                className={`work-index-filter${isActive ? " is-active" : ""}`}
                aria-pressed={isActive}
                onClick={() => handleFilterChange({ goal: goal.id })}
              >
                {goal.label} <small aria-hidden="true">{projectsForGoal(goal.id).length}</small>
              </button>
            );
          })}
        </div>
        <div id="work-industries" className="container work-index-filters" role="group" aria-label="Filter by sector">
          <span className="work-index-filter-name" aria-hidden="true">By industry</span>
          {filters.map((sector) => {
            const isActive = sector === activeSector;
            const count = sector === ALL_SECTORS
              ? projects.length
              : projects.filter((project) => project.sector === sector).length;
            return (
              <button
                key={sector}
                type="button"
                className={`work-index-filter${isActive ? " is-active" : ""}`}
                aria-pressed={isActive}
                onClick={() => handleFilterChange({ sector })}
              >
                {sector} <small aria-hidden="true">{count}</small>
              </button>
            );
          })}
        </div>
        {activeGoal && <p className="container work-index-goal-note">{buyerGoals.find(({ id }) => id === activeGoal)?.description}</p>}
      </div>

      <section className="gr-wi-list band-white" aria-label="Project index">
        <div className="container">
          {visibleProjects.length === 0 ? (
            <div className="work-empty-state" role="status">
              <h2>No projects match that filter.</h2>
              <p>Try clearing the filter to browse all {projects.length} client websites and software projects.</p>
              <button
                type="button"
                className="button button-primary"
                onClick={() => handleFilterChange({ sector: ALL_SECTORS })}
              >
                Show all projects
              </button>
            </div>
          ) : (
            blocks.map((block) => (
              <div className={`gr-wi-block gr-wi-block--${block.type}`} key={block.items.map((p) => p.slug).join("+")}>
                {block.items.map((project) => (
                  <WorkIndexCard key={project.slug} project={project} type={block.type} />
                ))}
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}

function WorkIndexCard({ project, type }: { project: Project; type: BlockType }) {
  const number = String(projects.findIndex((p) => p.slug === project.slug) + 1).padStart(2, "0");
  const cardStyle: CardMotionStyle = { viewTransitionName: `work-card-${project.slug}` };
  const sizes = type === "feature" || type === "system"
    ? "(max-width: 960px) 92vw, 720px"
    : type === "pair"
      ? "(max-width: 960px) 92vw, 46vw"
      : "(max-width: 960px) 92vw, 56vw";
  const showVisit = project.destination !== "unavailable";

  return (
    <article className="gr-wi-card" style={cardStyle}>
      <div className="gr-wi-link">
        <Link className="gr-wi-media gr-wi-media--framed" href={`/work/${project.slug}`} prefetch={false}>
          <div className="gr-browser-bar" aria-hidden="true"><span>{projectDisplayDomain(project)}</span></div>
          <div
            className="gr-wi-image"
            style={{ aspectRatio: projectArtworkRatio(project), viewTransitionName: `project-${project.slug}` } as CardMotionStyle}
          >
            <ProjectArtwork project={project} sizes={sizes} priority={type === "feature"} />
          </div>
          <span className="live-label">
            <i /> {projectDestinationLabel(project)}
          </span>
        </Link>
        <div className="gr-wi-meta">
          <span className="gr-number gr-wi-number" aria-hidden="true">{number}</span>
          <div className="gr-wi-heading">
            <p className="gr-kicker">{project.sector} <span aria-hidden="true">/</span> {formatCategory(project.category)}</p>
            <h2 className="gr-wi-title">
              <Link href={`/work/${project.slug}`} prefetch={false}>{project.name}</Link>
            </h2>
          </div>
          <div className="gr-wi-detail">
            <p className="gr-wi-description">
              {project.buyerOutcome ? `${project.buyerOutcome.problem} ${project.buyerOutcome.built} ${project.buyerOutcome.result}` : project.description}
            </p>
            <p className="gr-wi-goals">{buyerGoals.filter(({ id }) => project.goals.includes(id)).map(({ label }) => label).join(" · ")}</p>
            <ul className="gr-wi-stack" aria-label="Project technology">
              {project.techStack.map((technology) => <li className="gr-wi-stack-badge" key={technology}>{technology}</li>)}
            </ul>
            <div className="gr-wi-actions">
              <Link className="gr-wi-cta" href={`/work/${project.slug}`} prefetch={false}>
                View project <ArrowIcon direction="right" />
              </Link>
              {showVisit && (
                <a className="gr-wi-visit" href={project.url} target="_blank" rel="noopener noreferrer">
                  Visit website <ArrowIcon />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
