"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { fillFrame, ProjectArtwork, projectArtworkRatio } from "../project-artwork";
import { buyerGoals, formatCategory, isSoftwareProject, projectDestinationLabel, projectDisplayDomain, projects, projectsForGoal, sectors, type BuyerGoalId, type Project } from "../project-data";
import { ArrowIcon } from "../icons";

import { HeroProjectStage } from "./home/HeroProjectStage";
import { heroProjects } from "./home/project-scenes";

const ALL_SECTORS = "All work";

/* One filter is active at a time (a goal or an industry), so no choice can ever empty the index. */
type Filter = { sector: string } | { goal: BuyerGoalId };

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => void;
};

interface CardMotionStyle extends CSSProperties {
  viewTransitionName?: string;
}

type BlockType = "feature" | "split" | "split-reverse" | "pair" | "system";
type Block = { type: BlockType; items: Project[] };

/* Compose the visible projects into a rhythm of different presentations so
   the index never repeats one card: a cinematic feature first, then
   alternating editorial splits and staggered pairs, with live software
   always shown full-width inside a browser frame. */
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

export function WorkIndexBody() {
  const [filter, setFilter] = useState<Filter>({ sector: ALL_SECTORS });
  const [expanded, setExpanded] = useState(false);
  const filterBar = useRef<HTMLDivElement>(null);
  const filters = [ALL_SECTORS, ...sectors];
  const activeSector = "sector" in filter ? filter.sector : null;
  const activeGoal = "goal" in filter ? filter.goal : null;
  const visibleProjects: readonly Project[] = "goal" in filter
    ? projectsForGoal(filter.goal)
    : filter.sector === ALL_SECTORS
      ? projects
      : projects.filter((project) => project.sector === filter.sector);
  const selection = activeSector ?? buyerGoals.find(({ id }) => id === activeGoal)?.label;
  const blocks = composeBlocks(visibleProjects);

  // /work?goal=bookings, as linked from the homepage, opens on that goal. Unknown values are ignored.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("goal");
    const goal = buyerGoals.find(({ id }) => id === requested);
    const industry = params.get("industry");
    const sector = sectors.find((item) => item === industry);
    if (!goal && !sector) return;
    const frame = window.requestAnimationFrame(() => {
      if (goal) setFilter({ goal: goal.id });
      else if (sector) setFilter({ sector });
      filterBar.current?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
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
    window.history.replaceState(null, "", url.href);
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
      <section className="work-index-hero gr-wi-hero folio-arrival">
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
              Websites and business systems for Australian businesses. See what was built, why it took that shape and where it lives now.
            </p>
            <p className="eyebrow work-index-count">{projects.length} projects · The complete collection</p>
          </div>
        </div>
      </section>

      <div className="gr-wi-filter-bar" ref={filterBar} data-expanded={expanded}>
        <div className="container work-filter-summary" tabIndex={-1}>
          <p aria-live="polite" aria-atomic="true">
            <strong>{visibleProjects.length} of {projects.length}</strong> · {selection}
          </p>
          {activeSector !== ALL_SECTORS && (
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

      <section className="gr-wi-list" aria-label="Project index">
        <div className="container">
          {blocks.map((block) => (
            <div className={`gr-wi-block gr-wi-block--${block.type}`} key={block.items.map((p) => p.slug).join("+")}>
              {block.items.map((project) => (
                <WorkIndexCard key={project.slug} project={project} type={block.type} />
              ))}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function WorkIndexCard({ project, type }: { project: Project; type: BlockType }) {
  const [open, setOpen] = useState(false);
  const scene = heroProjects.find(item => item.slug === project.slug);
  const number = String(projects.findIndex((p) => p.slug === project.slug) + 1).padStart(2, "0");
  const cardStyle: CardMotionStyle = { viewTransitionName: `work-card-${project.slug}` };
  const sizes = type === "feature" || type === "system"
    ? "(max-width: 960px) 100vw, 1440px"
    : type === "pair"
      ? "(max-width: 960px) 92vw, 48vw"
      : "(max-width: 960px) 92vw, 60vw";

  return (
    <article className="gr-wi-card" data-reveal style={cardStyle}>
      <button className="scene-launch" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close presentation" : "Reveal project"} · {scene?.subjectLabel}</button>
      {open && scene && <HeroProjectStage items={[scene]} single />}
      <Link className="gr-wi-link" href={`/work/${project.slug}`} prefetch={false}>
        {!open && <div className="gr-wi-media gr-wi-media--framed">
          <div className="gr-browser-bar" aria-hidden="true"><span>{projectDisplayDomain(project)}</span></div>
          <div
            className="gr-wi-image"
            style={{ aspectRatio: scene?.poster ? "5 / 3" : projectArtworkRatio(project), viewTransitionName: `project-${project.slug}` } as CardMotionStyle}
          >
            {scene?.poster
              ? <Image src={scene.poster} alt={`${project.name} — ${scene.subjectLabel}`} width={960} height={576} style={fillFrame} sizes={sizes} preload={type === "feature"} />
              : <ProjectArtwork project={project} sizes={sizes} priority={type === "feature"} />}
          </div>
          <span className="live-label">
            <i /> {projectDestinationLabel(project)}
          </span>
        </div>}
        <div className="gr-wi-meta">
          <span className="gr-number gr-wi-number" aria-hidden="true">{number}</span>
          <div className="gr-wi-heading">
            <p className="gr-kicker">{project.sector} <span aria-hidden="true">/</span> {formatCategory(project.category)}</p>
            <h2 className="gr-wi-title">{project.name}</h2>
          </div>
          <div className="gr-wi-detail">
            <p className="gr-wi-description">
              {project.buyerOutcome ? `${project.buyerOutcome.problem} ${project.buyerOutcome.built} ${project.buyerOutcome.result}` : project.description}
            </p>
            <p className="gr-wi-goals">{buyerGoals.filter(({ id }) => project.goals.includes(id)).map(({ label }) => label).join(" · ")}</p>
            <ul className="gr-wi-stack" aria-label="Project technology">
              {project.techStack.map((technology) => <li className="gr-wi-stack-badge" key={technology}>{technology}</li>)}
            </ul>
            <span className="gr-wi-cta">
              View case study <ArrowIcon />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
