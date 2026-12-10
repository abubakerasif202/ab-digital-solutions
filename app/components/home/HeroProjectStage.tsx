"use client";
/* eslint-disable @next/next/no-img-element */

import "./project-stage.css";
import { getImageProps } from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { ArrowIcon } from "../../icons";

// Rendered stage width, measured on the live layout: ~90vw below the 1024px
// breakpoint, ~52vw in the two-column hero, capped near 870px on wide screens.
const STAGE_SIZES = "(max-width: 1023px) 90vw, (max-width: 1700px) 52vw, 880px";

/**
 * Responsive candidates for a stage image. The sources are 2400px-wide
 * screenshots, so serving them raw made phones download several times the
 * pixels they display (the homepage LCP). Every copy of one image (base layer,
 * breakout, inset and the preloader) uses these same props, so the browser
 * picks one candidate and reuses it from cache.
 */
function stageImageProps(src: string) {
  const { props } = getImageProps({ src, alt: "", width: 1600, height: 960, sizes: STAGE_SIZES });
  return { src: props.src, srcSet: props.srcSet, sizes: STAGE_SIZES };
}

export interface HeroStageProject {
  camera?: boolean;
  detail?: { src: string; alt: string };
  focalPosition?: string;
  poster?: string;
  slug: string;
  name: string;
  controlLabel: string;
  subjectLabel: string;
  sector: string;
  displayUrl: string;
  /** True when the client's site is live; hosted showcases and offline projects say so instead. */
  live: boolean;
  image: string;
  alt: string;
  imageFit: "contain" | "cover";
  imagePosition: string;
  backdrop: string;
  /** Art-directed clip-path isolating the featured subject inside the 5:3 canvas. */
  subjectClip: string;
  /** Transform origin for the brief breakout lift so the subject emerges beyond the frame edge. */
  breakoutOrigin: string;
  breakoutShiftX: string;
  breakoutShiftY: string;
  /** Single recognisable edge path in 1600×960 canvas coordinates (roofline, car body, or truck cab). */
  edgePath: string;
  edgeLength: number;
}

interface HeroProjectStageProps {
  items: readonly HeroStageProject[];
}

const REVEAL_MS = 860;

// Seeded so the server and client draw the same bolts for a project.
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

/**
 * Jagged teal discharge that leaves the lifted subject and runs out across the backdrop map.
 * Coordinates share the 1600×960 stage canvas; bolts reach well past it, so the layer overflows.
 */
function boltPaths(slug: string, origin: string) {
  const [ox, oy] = origin.split(" ").map((part) => Number.parseFloat(part) || 50);
  const random = seeded([...slug].reduce((sum, char) => sum + char.charCodeAt(0), 0));
  const startX = (ox / 100) * 1600;
  const startY = (oy / 100) * 960;
  return [-78, -46, -14, 18, 52].map((angle, index) => {
    const radians = ((angle + (random() - 0.5) * 16) * Math.PI) / 180;
    const length = 760 + random() * 520;
    const steps = 9;
    let d = `M ${startX.toFixed(0)} ${startY.toFixed(0)}`;
    for (let step = 1; step <= steps; step += 1) {
      const along = (length * step) / steps;
      const jitter = (random() - 0.5) * 110 * (step < steps ? 1 : 0.2);
      const x = startX + Math.cos(radians) * along - Math.sin(radians) * jitter;
      const y = startY + Math.sin(radians) * along + Math.cos(radians) * jitter;
      d += ` L ${x.toFixed(0)} ${y.toFixed(0)}`;
    }
    return { d, delay: index * 70 };
  });
}

export function HeroProjectStage({ items, single = false }: HeroProjectStageProps & { single?: boolean }) {
  const [playing, setPlaying] = useState(!single);
  const [focused, setFocused] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState(items[0].slug);
  const [displayedSlug, setDisplayedSlug] = useState(items[0].slug);
  const [revealing, setRevealing] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const traceGradId = useId().replaceAll(":", "");
  const requestSeqRef = useRef(0);
  const revealTimerRef = useRef<number | null>(null);
  const loadedImagesRef = useRef<Set<string>>(new Set([items[0].image]));

  const displayedRef = useRef(displayedSlug);

  useEffect(() => {
    displayedRef.current = displayedSlug;
  }, [displayedSlug]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(query.matches);
      if (query.matches) {
        if (revealTimerRef.current !== null) {
          window.clearTimeout(revealTimerRef.current);
          revealTimerRef.current = null;
        }
        setRevealing(false);
      }
    };
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    return () => {
      if (revealTimerRef.current !== null) window.clearTimeout(revealTimerRef.current);
    };
  }, []);

  const commitSwitch = useCallback((nextItem: HeroStageProject) => {
    const currentSlug = displayedRef.current;
    if (nextItem.slug === currentSlug) return;

    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setDisplayedSlug(nextItem.slug);
      setRevealing(false);
      return;
    }

    setDisplayedSlug(nextItem.slug);
    setRevealing(true);
    revealTimerRef.current = window.setTimeout(() => {
      revealTimerRef.current = null;
      setRevealing(false);
    }, REVEAL_MS);
  }, []);

  const selectProject = useCallback(
    (slug: string) => {
      const target = items.find((item) => item.slug === slug);
      if (!target) return;

      // Keep selected control, caption and case-study destination synchronised immediately.
      setSelectedSlug(slug);
      const seq = ++requestSeqRef.current;

      if (slug === displayedRef.current) return;

      // Keep the current image visible until the incoming image is decoded and ready.
      if (loadedImagesRef.current.has(target.image)) {
        commitSwitch(target);
        return;
      }

      const loader = new window.Image();
      loader.decoding = "async";
      // sizes and srcset before src, so the preloader fetches the same candidate the stage will show.
      const candidate = stageImageProps(target.image);
      loader.sizes = candidate.sizes;
      if (candidate.srcSet) loader.srcset = candidate.srcSet;
      loader.src = candidate.src;
      const finish = () => {
        loadedImagesRef.current.add(target.image);
        if (requestSeqRef.current !== seq) return;
        commitSwitch(target);
      };
      if (loader.complete && loader.naturalWidth > 0) {
        finish();
      } else if (typeof loader.decode === "function") {
        void loader.decode().then(finish, finish);
      } else {
        loader.onload = finish;
        loader.onerror = finish;
      }
    },
    [commitSwitch, items],
  );

  const displayedProject = items.find((item) => item.slug === displayedSlug) ?? items[0];
  const selectedProject = displayedProject;
  const selectedIndex = items.findIndex((item) => item.slug === selectedProject.slug);
  const showBreakout = revealing && !reducedMotion;
  const displayedImage = stageImageProps(displayedProject.image);

  function step(offset: number) {
    setPlaying(false);
    const index = items.findIndex(item => item.slug === selectedSlug);
    selectProject(items[(index + offset + items.length) % items.length].slug);
  }

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = window.setTimeout(() => setRevealing(true), single ? 20 : 650);
    const stop = window.setTimeout(() => setRevealing(false), single ? 900 : 1550);
    return () => { window.clearTimeout(start); window.clearTimeout(stop); };
  }, [single]);

  useEffect(() => {
    if (!playing || focused || reducedMotion || single) return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) selectProject(items[(selectedIndex + 1) % items.length].slug);
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [playing, focused, reducedMotion, single, items, selectProject, selectedIndex]);

  const stageStyle = {
    "--stage-backdrop": displayedProject.backdrop,
    "--subject-clip": displayedProject.subjectClip,
    "--breakout-origin": displayedProject.breakoutOrigin,
    "--breakout-x": displayedProject.breakoutShiftX,
    "--breakout-y": displayedProject.breakoutShiftY,
    "--camera-focus": displayedProject.focalPosition,
    "--edge-length": String(displayedProject.edgeLength),
  } as CSSProperties;

  return (
    <div
      className="gilt-stage"
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      data-camera={displayedProject.camera || undefined}
      data-project-stage
      data-active-slug={selectedProject.slug}
      data-displayed-slug={displayedProject.slug}
      data-revealing={showBreakout ? "true" : "false"}
      style={stageStyle}
    >
      <figure className="gilt-stage-figure">
        <div className="gilt-stage-shell">
          <span className="gilt-stage-chrome" aria-hidden="true">
            <span className="gilt-stage-index">
              Featured live build <span className="gilt-stage-count">{"// "}{String(selectedIndex + 1).padStart(2, "0")} of {String(items.length).padStart(2, "0")}</span>
            </span>
            <span className="gilt-stage-status" data-live={selectedProject.live || undefined}>
              <span className="gilt-stage-status-dot" />{selectedProject.live ? "Live" : "Showcase"}
              <span className="gilt-stage-domain">{selectedProject.displayUrl}</span>
            </span>
          </span>

          <span className="gilt-stage-media">
            <span className="gilt-stage-canvas">
              <img
                key={`base-${displayedProject.slug}`}
                className={`gilt-stage-img gilt-stage-img--current gilt-stage-img--${displayedProject.imageFit}${showBreakout ? " is-settling" : ""}`}
                {...displayedImage}
                alt={displayedProject.alt}
                width={1600}
                height={960}
                fetchPriority={displayedProject.slug === items[0].slug ? "high" : "auto"}
                loading="eager"
                decoding="async"
                style={{ backgroundColor: displayedProject.backdrop, objectPosition: displayedProject.imagePosition }}
              />
              {showBreakout && displayedSlug === "jufaja-homes" && <span className="house-photo-window" aria-hidden="true">
                <img className="gilt-stage-img gilt-stage-img--cover house-photo" {...displayedImage} alt="" style={{objectPosition:displayedProject.imagePosition}} />
              </span>}
            </span>

            {/* Pixel-aligned breakout layer: lifts the subject past the frame border with one original-gold edge trace, then settles cleanly into the live preview. */}
            {showBreakout && displayedProject.edgeLength > 0 && (
              <span key={`breakout-${displayedProject.slug}`} className="gilt-stage-breakout" aria-hidden="true">
                <span className="gilt-stage-breakout-body">
                  <img
                    className={`gilt-stage-img gilt-stage-img--subject gilt-stage-img--${displayedProject.imageFit}`}
                    {...displayedImage}
                    alt=""
                    width={1600}
                    height={960}
                    style={{ backgroundColor: displayedProject.backdrop, objectPosition: displayedProject.imagePosition }}
                  />
                  <svg className="gilt-stage-trace" viewBox="0 0 1600 960" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id={traceGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#2BD3C6" stopOpacity="0.15" />
                        <stop offset="30%" stopColor="#2BD3C6" stopOpacity="0.95" />
                        <stop offset="65%" stopColor="#B9FFF8" stopOpacity="1" />
                        <stop offset="100%" stopColor="#2BD3C6" stopOpacity="0.25" />
                      </linearGradient>
                    </defs>
                    <path
                      className="gilt-stage-trace-glow"
                      d={displayedProject.edgePath}
                      stroke="#2BD3C6"
                      strokeWidth="6.5"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      className="gilt-stage-trace-line"
                      d={displayedProject.edgePath}
                      stroke={`url(#${traceGradId})`}
                      strokeWidth="2.8"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </span>
            )}
            {showBreakout && displayedProject.edgeLength > 0 && (
              <svg key={`bolts-${displayedProject.slug}`} className="gilt-stage-bolts" viewBox="0 0 1600 960" aria-hidden="true" focusable="false">
                {boltPaths(displayedProject.slug, displayedProject.breakoutOrigin).map((bolt) => (
                  <g key={bolt.d} style={{ "--bolt-delay": `${bolt.delay}ms` } as CSSProperties}>
                    <path className="gilt-stage-bolt-glow" d={bolt.d} pathLength={100} />
                    <path className="gilt-stage-bolt" d={bolt.d} pathLength={100} />
                  </g>
                ))}
              </svg>
            )}
            {!displayedProject.camera && displayedSlug !== "jufaja-homes" && displayedSlug !== "mrk-removals-adelaide" && <span key={displayedSlug} className="scene-inset">
              {displayedSlug === "247-inventory-system" ? <span className="scene-stock">Demo transfer<br/>Workshop A → Workshop B<br/>4 tyres · received</span> :
              <picture>{displayedSlug === "on-call-trailers" && <source media="(max-width: 600px)" srcSet="/project-scenes/trailer-options.webp" />}
              <img {...(displayedProject.detail ? { src: displayedProject.detail.src } : displayedImage)} alt={displayedProject.detail?.alt ?? displayedProject.subjectLabel} style={{objectPosition: displayedProject.focalPosition, transform: displayedProject.detail ? undefined : "scale(1.75)", transformOrigin: displayedProject.focalPosition}}/></picture>}
            </span>}
          </span>
        </div>

        <figcaption className="gilt-stage-caption">
          <div className="gilt-stage-meta">
            <span className="gilt-stage-sector">{selectedProject.subjectLabel}</span>
            <strong className="gilt-stage-name" data-stage-project-name>
              {selectedProject.name}
            </strong>
          </div>
          <Link
            className="gilt-stage-case-link"
            href={`/work/${selectedProject.slug}`}
            prefetch={false}
            data-stage-case-link
          >
            View case study <ArrowIcon />
          </Link>
        </figcaption>
      </figure>

      {!single && <div className="scene-controls">
        <button type="button" aria-label="Previous project" onClick={() => step(-1)}>←</button>
        <label>Choose project<select value={selectedSlug} onChange={event => { setPlaying(false); selectProject(event.target.value); }}>
          {items.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
        </select></label>
        <button type="button" aria-label="Next project" onClick={() => step(1)}>→</button>
        {!reducedMotion && <button className="scene-play" type="button" onClick={() => setPlaying(!playing)}>{playing ? "Pause slideshow" : "Play slideshow"}</button>}
      </div>}
    </div>
  );
}
