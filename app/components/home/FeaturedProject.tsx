"use client";

import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { ArrowIcon } from "../../icons";

import "./featured-project.css";

type Slide = {
  liveUrl?: string;
  slug: string;
  name: string;
  sector: string;
  image: string;
  alt: string;
  width: number;
  height: number;
};

const number = (value: number) => String(value).padStart(2, "0");

const slideSizes = "(max-width: 760px) 92vw, (max-width: 1024px) 680px, (max-width: 1440px) 48vw, 660px";
const interval = 6500;

function prepareCapture(slide: Slide) {
  const { props } = getImageProps({ src: slide.image, alt: "", width: slide.width, height: slide.height, sizes: slideSizes });
  const candidate = new window.Image();
  candidate.sizes = slideSizes;
  if (props.srcSet) candidate.srcset = props.srcSet;
  candidate.src = props.src;
  return candidate.decode().then(() => true, () => false);
}

export function HeroProjectStage({ items }: { items: readonly Slide[] }) {
  const [index, setIndex] = useState(0);
  const [requested, setRequested] = useState<number | null>(null);
  const [touching, setTouching] = useState(false);
  const root = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [retry, setRetry] = useState(0);
  const running = requested === null && !touching && items.length > 1 && visible && foreground && !paused && !hovered && !focused && !reducedMotion;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(motion.matches);
    const syncVisibility = () => setForeground(!document.hidden);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (root.current) observer.observe(root.current);
    syncMotion();
    syncVisibility();
    motion.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    // Retain the current slide and its link until the next capture is decoded.
    const next = (index + 1 + (retry % (items.length - 1))) % items.length;
    const slide = items[next];
    const ready = prepareCapture(slide);
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void ready.then((loaded) => {
        if (cancelled || document.hidden) return;
        if (loaded) {
          setIndex(next);
          setRetry(0);
        } else {
          setRetry(value => value + 1);
        }
      });
    }, interval);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [index, items, retry, running]);

  // A burst of arrow presses must resolve to the final request, not the
  // last download to finish. Keep the old image and link together meanwhile.
  useEffect(() => {
    if (requested === null) return;
    let cancelled = false;
    void prepareCapture(items[requested]).then(loaded => {
      if (cancelled) return;
      if (loaded) setIndex(requested);
      setRequested(null);
    });
    return () => { cancelled = true; };
  }, [items, requested]);

  const project = items[index];
  if (!project) return null;

  function move(step: number) {
    setRetry(0);
    setRequested(current => ((current ?? index) + step + items.length) % items.length);
  }

  return (
    <figure
      ref={root}
      className="hero-stage"
      aria-label="Featured client projects"
      aria-roledescription="carousel"
      data-project-stage
      data-running={running}
      data-displayed-slug={project.slug}
      onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div className="hero-stage-frame">
        <div className="hero-stage-bar">
          <span className="hero-stage-dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="hero-stage-label">{project.sector}</span>
          <span className="hero-stage-count">{number(index + 1)} / {number(items.length)}</span>
        </div>
        <div className="stage-aperture">
          <div
            className={project.slug === "jufaja-homes" ? "hero-stage-media hero-stage-trim" : "hero-stage-media"}
            style={{ touchAction: "pan-y pinch-zoom" }}
            onPointerDown={event => {
              if (event.pointerType === "touch" && event.isPrimary) {
                setTouching(true);
                touch.current = { x: event.clientX, y: event.clientY };
              }
            }}
            onPointerCancel={() => { touch.current = null; setTouching(false); }}
            onPointerUp={event => {
              setTouching(false);
              const start = touch.current;
              touch.current = null;
              if (!start || event.pointerType !== "touch" || !event.isPrimary) return;
              const dx = event.clientX - start.x;
              if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(event.clientY - start.y) * 1.5) move(dx < 0 ? 1 : -1);
            }}
          >
            <Image
              key={project.slug}
              className="hero-stage-img"
              src={project.image}
              alt={project.alt}
              width={project.width}
              height={project.height}
              sizes={slideSizes}
              loading="eager"
              fetchPriority={index === 0 ? "high" : "auto"}
            />
          </div>
        </div>
        <span className="stage-track" aria-hidden="true">
          {running && <span key={project.slug + retry} style={{ animationDuration: interval + "ms" }} />}
        </span>
      </div>
      <figcaption className="hero-stage-caption">
        <div className="hero-stage-meta">
          <strong aria-live={running ? "off" : "polite"} aria-atomic="true" data-stage-project-name>
            <span className="sr-only">{index + 1} of {items.length}: </span>{project.name}
          </strong>
          <Link href={`/work/${project.slug}`} prefetch={false} data-stage-case-link>
            Case study <ArrowIcon direction="right" />
          </Link>
          {project.liveUrl && (
            <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
              Live site <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
        <div className="hero-stage-controls">
          <button type="button" aria-label="Previous project" onClick={() => move(-1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          {!reducedMotion && items.length > 1 && (
            <button type="button" aria-label={paused ? "Play slideshow" : "Pause slideshow"} onClick={() => setPaused(value => !value)}>
              {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
            </button>
          )}
          <button type="button" aria-label="Next project" onClick={() => move(1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
