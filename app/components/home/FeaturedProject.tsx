"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ArrowIcon } from "../../icons";

type Slide = {
  slug: string;
  name: string;
  sector: string;
  displayUrl?: string;
  image: string;
  alt: string;
  width: number;
  height: number;
};

const number = (value: number) => String(value).padStart(2, "0");

export function HeroProjectStage({ items }: { items: readonly Slide[] }) {
  const [index, setIndex] = useState(0);
  const project = items[index];
  if (!project) return null;

  function move(step: number) {
    setIndex(current => (current + step + items.length) % items.length);
  }

  const ratio = project.slug === "jufaja-homes" ? "2400 / 1237" : `${project.width} / ${project.height}`;

  return (
    <figure className="hero-stage" aria-label="Featured client project" data-project-stage>
      <div className="hero-stage-frame-wrap">
        <div className="hero-stage-frame">
          <div className="hero-stage-bar">
            <span className="hero-stage-dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="hero-stage-address">
              <span className="hero-stage-status" aria-hidden="true" />
              <span className="hero-stage-label">{project.displayUrl ?? project.sector}</span>
            </span>
            <span className="hero-stage-count">{number(index + 1)} / {number(items.length)}</span>
            <span className="hero-stage-progress" aria-hidden="true">
              <i style={{ transform: `scaleX(${(index + 1) / items.length})` }} />
            </span>
          </div>
          <div
            className={project.slug === "jufaja-homes" ? "hero-stage-media hero-stage-trim" : "hero-stage-media"}
            style={{ aspectRatio: ratio }}
          >
            <Image
              key={project.slug}
              className="hero-stage-img"
              src={project.image}
              alt={project.alt}
              width={project.width}
              height={project.height}
              sizes="(max-width: 760px) 92vw, (max-width: 1024px) 680px, (max-width: 1440px) 48vw, 660px"
              loading="eager"
              fetchPriority={index === 0 ? "high" : "auto"}
            />
          </div>
        </div>
      </div>
      <figcaption className="hero-stage-caption">
        <div className="hero-stage-meta">
          <div className="hero-stage-title-group">
            <span className="hero-stage-sector">{project.sector}</span>
            <strong aria-live="polite" aria-atomic="true" data-stage-project-name>
              <span className="sr-only">{index + 1} of {items.length}: </span>{project.name}
            </strong>
          </div>
          <Link href={`/work/${project.slug}`} prefetch={false} data-stage-case-link>
            View project <ArrowIcon direction="right" />
          </Link>
        </div>
        <div className="hero-stage-controls">
          <button type="button" aria-label="Previous project" onClick={() => move(-1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Next project" onClick={() => move(1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
