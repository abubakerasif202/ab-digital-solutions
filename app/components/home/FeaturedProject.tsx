"use client";

import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { ArrowIcon } from "../../icons";

import "./featured-project.css";

type Slide = {
  liveUrl?: string;
  mobile?: string;
  scroll?: string;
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
const mobileSizes = "(max-width: 760px) 22vw, 180px";
const interval = 6500;

function prepareCapture(slide: Slide) {
  const { props } = getImageProps({ src: slide.image, alt: "", width: slide.width, height: slide.height, sizes: slideSizes });
  const candidate = new window.Image();
  candidate.sizes = slideSizes;
  if (props.srcSet) candidate.srcset = props.srcSet;
  candidate.src = props.src;
  return new Promise<boolean>(resolve => {
    const timeout = window.setTimeout(() => resolve(false), 5500);
    void candidate.decode().then(() => resolve(true), () => resolve(false))
      .finally(() => window.clearTimeout(timeout));
  });
}

function shuffle(count: number, previous?: number) {
  const deck = Array.from({ length: count }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  if (count > 1 && deck[0] === previous) [deck[0], deck[1]] = [deck[1], deck[0]];
  return deck;
}

export function HeroProjectStage({ items }: { items: readonly Slide[] }) {
  const [index, setIndex] = useState(0);
  const [requested, setRequested] = useState<number | null>(null);
  const opening = useRef<number | null>(null);
  const [touching, setTouching] = useState(false);
  const root = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const [globalPaused, setGlobalPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const deck = useRef<number[]>([]);
  const [ready, setReady] = useState(false);
  const [resume, setResume] = useState(false);
  const capture = useRef<HTMLImageElement>(null);
  const [previous, setPrevious] = useState<Slide | null>(null);
  const [retry, setRetry] = useState(0);
  const [scrollTourReady, setScrollTourReady] = useState(false);
  const running = ready && requested === null && !touching && items.length > 1 && visible && foreground && !paused && !globalPaused && (resume || (!hovered && !focused)) && !reducedMotion;

  function cancelOpening() {
    if (opening.current === null) return;
    // Keep the poster as slide one and return the unshown slide to the deck.
    deck.current = [opening.current, ...deck.current.filter(value => value !== 0)];
    opening.current = null;
    setRequested(null);
  }

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      setReducedMotion(motion.matches);
      if (motion.matches) cancelOpening();
    };
    const syncVisibility = () => {
      if (document.hidden) cancelOpening();
      setForeground(!document.hidden);
    };
    const syncGlobalPause = (event?: Event) => {
      const custom = event as CustomEvent<{ paused?: boolean }> | undefined;
      const isPaused = custom?.detail?.paused ?? document.documentElement.getAttribute("data-motion-paused") === "true";
      setGlobalPaused(isPaused);
      if (isPaused) cancelOpening();
    };
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (root.current) observer.observe(root.current);
    const readyFrame = window.requestAnimationFrame(() => {
      syncMotion();
      syncGlobalPause();
      syncVisibility();
      setReady(true);
    });
    // Keep the eager SSR poster as the opening slide so first paint and first scroll
    // never stall downloading and decoding a second hero capture immediately on mount.
    // Shuffle the remaining slides into the deck for autoplay.
    if (!motion.matches && document.documentElement.getAttribute("data-motion-paused") !== "true" && items.length > 1) {
      deck.current = shuffle(items.length, 0).filter((value) => value !== 0);
    }
    motion.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisibility);
    window.addEventListener("ab-motion-pause", syncGlobalPause);
    return () => {
      window.cancelAnimationFrame(readyFrame);
      observer.disconnect();
      motion.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisibility);
      window.removeEventListener("ab-motion-pause", syncGlobalPause);
    };
  }, [items.length]);

  useEffect(() => {
    if (!running) return;
    // Retain the current slide and its link until the next capture is decoded.
    // Delay preloading the next slide until shortly before the swap so first scroll
    // never stalls decoding an off-screen slide capture.
    if (!deck.current.length) deck.current = shuffle(items.length, index);
    const next = deck.current[0];
    const slide = items[next];
    let cancelled = false;
    let ready: Promise<boolean> | null = null;
    const preloadTimer = window.setTimeout(() => {
      if (!cancelled && !document.hidden) ready = prepareCapture(slide);
    }, Math.max(2400, interval - 1800));
    const timer = window.setTimeout(() => {
      const pending = ready ?? prepareCapture(slide);
      void pending.then((loaded) => {
        if (cancelled || document.hidden) return;
        deck.current.shift();
        if (loaded) {
          setPrevious(items[index] ?? null);
          setIndex(next);
          setRetry(0);
        } else {
          setRetry(value => value + 1);
        }
      });
    }, interval);
    return () => {
      cancelled = true;
      window.clearTimeout(preloadTimer);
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
      if (loaded) {
        deck.current = deck.current.filter(value => value !== requested);
        setPrevious(items[index] ?? null);
        setIndex(requested);
      } else if (opening.current !== null) {
        // The server poster becomes the opening slide on a failed first decode.
        deck.current = deck.current.filter(value => value !== index);
      }
      opening.current = null;
      setRequested(null);
    });
    return () => { cancelled = true; };
  }, [items, requested, index]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setScrollTourReady(true), 2600);
    return () => window.clearTimeout(timer);
  }, [running, index]);

  useEffect(() => {
    if (previous === null) return;
    const timer = window.setTimeout(() => setPrevious(null), 500);
    return () => window.clearTimeout(timer);
  }, [previous, index]);

  const project = items[index];
  if (!project) return null;

  function move(step: number) {
    setResume(false);
    setRetry(0);
    const fromPoster = opening.current !== null;
    opening.current = null;
    setRequested(current => ((fromPoster ? index : current ?? index) + step + items.length) % items.length);
  }

  return (
    <figure
      ref={root}
      className="hero-stage"
      aria-label="Featured client projects"
      aria-roledescription="carousel"
      data-project-stage
      data-tilt
      data-running={running}
      data-settled={ready && requested === null}
      data-displayed-slug={project.slug}
      onPointerEnter={event => { if (event.pointerType === "mouse") { cancelOpening(); setHovered(true); setResume(false); } }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => { cancelOpening(); setFocused(true); setResume(false); }}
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
          {previous !== null && !reducedMotion && (
            <Image
              key={`outgoing-${previous.slug}`}
              className="stage-outgoing"
              src={previous.image}
              alt=""
              aria-hidden="true"
              width={previous.width}
              height={previous.height}
              sizes={slideSizes}
              loading="eager"
            />
          )}
          <div
            className={project.slug === "jufaja-homes" ? "hero-stage-media hero-stage-trim" : "hero-stage-media"}
            style={{ touchAction: "pan-y pinch-zoom" }}
            onPointerDown={event => {
              if (event.pointerType === "touch" && event.isPrimary) {
                cancelOpening();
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
              ref={capture}
              className="hero-stage-img"
              src={project.image}
              alt={project.alt}
              width={project.width}
              height={project.height}
              sizes={slideSizes}
              loading="eager"
              fetchPriority={index === 0 ? "high" : "auto"}
            />
            {project.scroll && running && scrollTourReady && (
              <Image
                key={`scroll-${project.slug}-${retry}`}
                className="stage-scroll"
                src={project.scroll}
                alt=""
                aria-hidden="true"
                width={960}
                height={2136}
                sizes={slideSizes}
                loading="lazy"
                decoding="async"
              />
            )}
          </div>
        </div>
        {project.mobile && (
          <span key={project.slug} className="stage-phone" aria-hidden="true">
            <Image
              src={project.mobile}
              alt=""
              width={390}
              height={844}
              sizes={mobileSizes}
              loading="lazy"
              decoding="async"
            />
          </span>
        )}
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
            <button type="button" aria-label={paused ? "Play slideshow" : "Pause slideshow"} onClick={() => { cancelOpening(); setResume(paused); setPaused(!paused); }}>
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
