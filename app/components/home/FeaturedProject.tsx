"use client";

import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { BuyerGoalId } from "../../project-data";
import { ArrowIcon } from "../../icons";

import "./featured-project.css";

type Slide = {
  goal: BuyerGoalId;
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

const slideSizes = "(max-width: 960px) 88vw, (max-width: 1440px) 46vw, 600px";
const mobileSizes = "(max-width: 960px) 20vw, 140px";
const interval = 6500;
let arrived = false;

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
  const [previous, setPrevious] = useState<Slide | null>(null);
  const [retry, setRetry] = useState(0);
  const [tour, setTour] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const running = ready && requested === null && !touching && items.length > 1 && visible && foreground && !paused && !globalPaused && (resume || (!hovered && !focused)) && !reducedMotion;

  useEffect(() => {
    const hero = root.current?.closest<HTMLElement>('[data-scene="hero"]');
    const finish = () => hero?.removeAttribute("data-arrival");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      setReducedMotion(motion.matches);
      if (motion.matches) finish();
    };
    const syncVisibility = () => {
      if (document.hidden) finish();
      setForeground(!document.hidden);
    };
    const syncGlobalPause = (event?: Event) => {
      const custom = event as CustomEvent<{ paused?: boolean }> | undefined;
      const isPaused = custom?.detail?.paused ?? document.documentElement.getAttribute("data-motion-paused") === "true";
      setGlobalPaused(isPaused);
      if (isPaused) finish();
    };
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (!entry.isIntersecting) finish();
    });
    if (root.current) observer.observe(root.current);
    const readyFrame = window.requestAnimationFrame(() => {
      syncMotion();
      syncGlobalPause();
      syncVisibility();
      setReady(true);
      const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (!arrived && navigation?.type !== "back_forward" && !document.hidden &&
          !motion.matches && !document.documentElement.hasAttribute("data-motion-paused") &&
          root.current && root.current.getBoundingClientRect().top < window.innerHeight && window.scrollY === 0) {
        hero?.setAttribute("data-arrival", "");
      }
      arrived = true;
    });
    // Keep the eager SSR poster as the opening slide so first paint and first scroll
    // never stall downloading and decoding a second hero capture immediately on mount.
    // Shuffle the remaining slides into the deck for autoplay.
    if (items.length > 1) {
      deck.current = shuffle(items.length, 0).filter((value) => value !== 0);
    }
    motion.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisibility);
    window.addEventListener("ab-motion-pause", syncGlobalPause);
    return () => {
      window.cancelAnimationFrame(readyFrame);
      finish();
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
          setTour(null);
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
        setTour(null);
        setPrevious(items[index] ?? null);
        setIndex(requested);
        setAnnouncement(`Project ${requested + 1} of ${items.length}: ${items[requested].name}`);
      } else {
        setAnnouncement("Project could not load. Try again.");
      }
      setRequested(null);
    });
    return () => { cancelled = true; };
  }, [items, requested, index]);

  useEffect(() => {
    if (!running || !items[index]?.scroll) return;
    const timer = window.setTimeout(() => setTour(index), 1300);
    return () => window.clearTimeout(timer);
  }, [running, index, items]);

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
    setRequested(current => ((current ?? index) + step + items.length) % items.length);
  }

  return (
    <figure
      ref={root}
      className="hero-stage"
      aria-label="Featured client projects"
      aria-roledescription="carousel"
      data-project-stage
      data-goal={project.goal}
      data-running={running}
      data-motion={ready && visible && foreground && !globalPaused && !reducedMotion}
      data-settled={ready && requested === null}
      data-displayed-slug={project.slug}
      onPointerEnter={event => { if (event.pointerType === "mouse") { setHovered(true); setResume(false); } }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => { setFocused(true); setResume(false); }}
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
          <span className="stage-id">Project <span className="hero-stage-count">{number(index + 1)} / {number(items.length)}</span></span>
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
            {project.scroll && running && tour === index && (
              <Image
                key={`scroll-${project.slug}-${retry}`}
                className="stage-scroll"
                onLoad={event => { event.currentTarget.dataset.loaded = "true"; }}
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
              onError={event => { event.currentTarget.parentElement?.setAttribute("hidden", ""); }}
              alt=""
              width={390}
              height={844}
              sizes={mobileSizes}
              loading="lazy"
              decoding="async"
            />
          </span>
        )}
        <svg className="stage-track" viewBox="0 0 400 10" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 9Q200 -7 400 9" />
          {running && <path key={project.slug + retry} pathLength="1" d="M0 9Q200 -7 400 9" style={{ animationDuration: interval + "ms" }} />}
        </svg>
      </div>
      <figcaption className="hero-stage-caption">
        <div className="hero-stage-meta">
          <span className="sr-only" role="status">{announcement}</span>
          <strong data-stage-project-name>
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
            <button type="button" aria-label={paused ? "Play slideshow" : "Pause slideshow"} onClick={() => { setResume(paused); setPaused(!paused); }}>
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
