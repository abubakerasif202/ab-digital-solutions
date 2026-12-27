"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ArrowIcon } from "../../icons";

type Slide = {
  slug: string;
  name: string;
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

  return (
    <figure className="noir-feature" aria-label="Featured project" data-project-stage>
      <div className="noir-screen">
        <div className="noir-bar">
          Featured work
          <span>{number(index + 1)} / {number(items.length)}</span>
        </div>
        {/* Only the original Jufaja capture includes 113 blank rows at the bottom. */}
        <div className={project.slug === "jufaja-homes" ? "noir-trim" : undefined}>
          <Image
            key={project.slug}
            className="gilt-stage-img--current"
            src={project.image}
            alt={project.alt}
            width={project.width}
            height={project.height}
            sizes="(max-width: 550px) calc(100vw - 36px), (max-width: 960px) min(90vw, 680px), (max-width: 1700px) 44vw, 760px"
            loading="eager"
            fetchPriority={index === 0 ? "high" : "auto"}
          />
        </div>
      </div>
      <figcaption>
        <strong aria-live="polite" aria-atomic="true" data-stage-project-name>
          <span className="sr-only">{index + 1} of {items.length}: </span>{project.name}
        </strong>
        <Link href={`/work/${project.slug}`} prefetch={false} data-stage-case-link>
          View case study <ArrowIcon />
        </Link>
        <div className="noir-controls">
          <button type="button" aria-label="Previous project" onClick={() => move(-1)}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" aria-label="Next project" onClick={() => move(1)}><ChevronRight aria-hidden="true" /></button>
        </div>
      </figcaption>
    </figure>
  );
}
