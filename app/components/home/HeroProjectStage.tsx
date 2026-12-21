"use client";
/* eslint-disable @next/next/no-img-element */

import "./project-stage.css";
import { preload } from "react-dom";
import { getImageProps } from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { ArrowIcon } from "../../icons";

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

// Rendered stage width, measured on the live layout: ~90vw below the 1024px
// breakpoint, ~52vw in the two-column hero, capped near 870px on wide screens.
const STAGE_SIZES = "(max-width: 1023px) 90vw, (max-width: 1700px) 52vw, 880px";

/**
 * Responsive candidates for a stage image, so phones never download more pixels than they show
 * (projects without a 5:3 poster fall back to 2400px captures). Every copy of one image (base
 * layer, breakout, inset and the preloader) uses these same props, so the browser fetches one.
 */
function stageImageProps(src: string) {
  const { props } = getImageProps({ src, alt: "", width: 1600, height: 960, sizes: STAGE_SIZES });
  return { src: props.src, srcSet: props.srcSet, sizes: STAGE_SIZES };
}

/** Returns the real 5:3 stage poster when present, falling back to the primary project capture. */
export function resolveStagePoster(item: Pick<HeroStageProject, "poster" | "image">): string {
  return item.poster ?? item.image;
}

export function HeroProjectStage({ items, single = false }: HeroProjectStageProps & { single?: boolean }) {
  const [split, setSplit] = useState<number | null>(null);
  const [playing, setPlaying] = useState(!single);
  const [focused, setFocused] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState(items[0].slug);
  const [displayedSlug, setDisplayedSlug] = useState(items[0].slug);
  const [revealing, setRevealing] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [openingReady, setOpeningReady] = useState(false);

  const traceGradId = useId().replaceAll(":", "");
  const requestSeqRef = useRef(0);
  const revealTimerRef = useRef<number | null>(null);
  const openingEnhancedRef = useRef(false);
  const baseImgRef = useRef<HTMLImageElement | null>(null);
  const loadedAssetsRef = useRef<Set<string>>(new Set());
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

  // Confirm when the opening project's real poster has actually loaded in the browser.
  useEffect(() => {
    const img = baseImgRef.current;
    const firstAsset = resolveStagePoster(items[0]);
    if (img && img.complete && img.naturalWidth > 0) {
      loadedAssetsRef.current.add(firstAsset);
      setOpeningReady(true);
    }
  }, [items]);

  // Enhance the opening project with motion ONLY once its poster is ready and motion is permitted.
  useEffect(() => {
    if (!openingReady || reducedMotion || openingEnhancedRef.current) return;
    if (displayedRef.current !== items[0].slug) return;
    const start = window.setTimeout(() => {
      if (openingEnhancedRef.current) return;
      openingEnhancedRef.current = true;
      setRevealing(true);
      if (revealTimerRef.current !== null) window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = window.setTimeout(() => {
        revealTimerRef.current = null;
        setRevealing(false);
      }, REVEAL_MS);
    }, single ? 20 : 280);
    return () => {
      window.clearTimeout(start);
    };
  }, [openingReady, reducedMotion, single, items]);

  const commitSwitch = useCallback((nextItem: HeroStageProject) => {
    const currentSlug = displayedRef.current;
    if (nextItem.slug === currentSlug) return;

    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setDisplayedSlug(nextItem.slug);
    if (reduce) {
      setRevealing(false);
      return;
    }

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

      setSelectedSlug(slug);
      const seq = ++requestSeqRef.current;

      if (slug === displayedRef.current) return;

      const assetSrc = resolveStagePoster(target);
      if (loadedAssetsRef.current.has(assetSrc)) {
        commitSwitch(target);
        return;
      }

      const loader = new window.Image();
      loader.decoding = "async";
      // sizes and srcset before src, so the preloader fetches the same candidate the stage will show.
      const candidate = stageImageProps(assetSrc);
      loader.sizes = candidate.sizes;
      if (candidate.srcSet) loader.srcset = candidate.srcSet;
      loader.src = candidate.src;
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        loadedAssetsRef.current.add(assetSrc);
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
  const showBreakout = revealing && !reducedMotion && openingReady;
  const displayedSrc = resolveStagePoster(displayedProject);
  const displayedImage = stageImageProps(displayedSrc);
  if (displayedProject.slug === items[0].slug) {
    preload(displayedImage.src, {
      as: "image",
      imageSrcSet: displayedImage.srcSet,
      imageSizes: displayedImage.sizes,
      fetchPriority: "high",
    });
  }
  const isPoster = Boolean(displayedProject.poster);
  const objectPosition = isPoster ? "center top" : displayedProject.imagePosition;

  function step(offset: number) {
    setPlaying(false);
    const index = items.findIndex((item) => item.slug === selectedSlug);
    selectProject(items[(index + offset + items.length) % items.length].slug);
  }

  useEffect(() => {
    if (!playing || focused || reducedMotion || single || !openingReady) return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) selectProject(items[(selectedIndex + 1) % items.length].slug);
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [playing, focused, reducedMotion, single, openingReady, items, selectProject, selectedIndex]);

  const stageStyle = {
    "--split": `${split ?? 34}%`,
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
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      data-comparing={split !== null || undefined}
      data-camera={displayedProject.camera && openingReady && !reducedMotion ? "true" : undefined}
      data-project-stage
      data-active-slug={selectedProject.slug}
      data-displayed-slug={displayedProject.slug}
      data-revealing={showBreakout ? "true" : "false"}
      data-opening-ready={openingReady ? "true" : "false"}
      style={stageStyle}
    >
      <figure className="gilt-stage-figure">
        <div className="gilt-stage-shell">
          <span className="gilt-stage-chrome" aria-hidden="true">
            <span className="gilt-stage-index">
              Featured project <span className="gilt-stage-count">{"// "}{String(selectedIndex + 1).padStart(2, "0")} of {String(items.length).padStart(2, "0")}</span>
            </span>
            <span className="gilt-stage-status" data-live={selectedProject.live || undefined}>
              <span className="gilt-stage-status-dot" />{selectedProject.live ? "Live" : "Showcase"}
              <span className="gilt-stage-domain">{selectedProject.displayUrl}</span>
            </span>
          </span>

          <span className="gilt-stage-media">
            <span className="gilt-stage-canvas">
              <img
                ref={baseImgRef}
                key={`base-${displayedProject.slug}`}
                className={`gilt-stage-img gilt-stage-img--current gilt-stage-img--${displayedProject.imageFit}${showBreakout ? " is-settling" : ""}`}
                {...displayedImage}
                alt={displayedProject.alt}
                width={960}
                height={576}
                fetchPriority={displayedProject.slug === items[0].slug ? "high" : "auto"}
                loading="eager"
                decoding={displayedProject.slug === items[0].slug ? "sync" : "async"}
                onLoad={() => {
                  loadedAssetsRef.current.add(displayedSrc);
                  if (!openingReady) setOpeningReady(true);
                }}
                style={{ backgroundColor: displayedProject.backdrop, objectPosition }}
              />
              {showBreakout && displayedSlug === "jufaja-homes" && (
                <span className="house-photo-window" aria-hidden="true">
                  <img
                    className="gilt-stage-img gilt-stage-img--cover house-photo"
                    {...displayedImage}
                    alt=""
                    width={960}
                    height={576}
                    style={{ objectPosition }}
                  />
                </span>
              )}
            </span>

            {/* Brushed-gold edge trace enhancement: only mounts once the real poster is loaded and motion is enabled. */}
            {showBreakout && displayedProject.edgeLength > 0 && (
              <span key={`breakout-${displayedProject.slug}`} className="gilt-stage-breakout" aria-hidden="true">
                <span className="gilt-stage-breakout-body">
                  <img
                    className={`gilt-stage-img gilt-stage-img--subject gilt-stage-img--${displayedProject.imageFit}`}
                    {...displayedImage}
                    alt=""
                    width={960}
                    height={576}
                    style={{ backgroundColor: displayedProject.backdrop, objectPosition }}
                  />
                  <svg className="gilt-stage-trace" viewBox="0 0 1600 960" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id={traceGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#C9A45C" stopOpacity="0.2" />
                        <stop offset="32%" stopColor="#C9A45C" stopOpacity="0.95" />
                        <stop offset="66%" stopColor="#F3E2BA" stopOpacity="1" />
                        <stop offset="100%" stopColor="#C9A45C" stopOpacity="0.25" />
                      </linearGradient>
                    </defs>
                    <path
                      className="gilt-stage-trace-glow"
                      d={displayedProject.edgePath}
                      stroke="#C9A45C"
                      strokeWidth="6"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      className="gilt-stage-trace-line"
                      d={displayedProject.edgePath}
                      stroke={`url(#${traceGradId})`}
                      strokeWidth="2.6"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </span>
            )}

            {openingReady && !displayedProject.camera && displayedSlug !== "jufaja-homes" && displayedSlug !== "mrk-removals-adelaide" && (
              <span key={displayedSlug} className="scene-inset">
                {displayedSlug === "247-inventory-system" ? (
                  <span className="scene-stock">Demo transfer<br />Workshop A → Workshop B<br />4 tyres · received</span>
                ) : (
                  <picture>
                    {displayedSlug === "on-call-trailers" && <source media="(max-width: 600px)" srcSet="/project-scenes/trailer-options.webp" />}
                    <img
                      {...(displayedProject.detail ? { src: displayedProject.detail.src } : displayedImage)}
                      alt={displayedProject.detail?.alt ?? displayedProject.subjectLabel}
                      width={960}
                      height={576}
                      loading="lazy"
                      decoding="async"
                      style={{
                        objectPosition: displayedProject.focalPosition,
                        transform: displayedProject.detail ? undefined : "scale(1.75)",
                        transformOrigin: displayedProject.focalPosition,
                      }}
                    />
                  </picture>
                )}
              </span>
            )}
            {openingReady && !single && (
              <span className="draft-lens">
                <svg width="0" height="0" aria-hidden="true" focusable="false">
                  <filter id={`edges-${traceGradId}`} colorInterpolationFilters="sRGB">
                    <feColorMatrix type="saturate" values="0" />
                    <feConvolveMatrix order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true" />
                    <feColorMatrix values="1.36 0 0 0 .02  0 1.12 0 0 .08  0 0 .72 0 .09  0 0 0 1 0" />
                  </filter>
                </svg>
                <span className="draft-print" aria-hidden="true">
                  <img
                    className={`gilt-stage-img gilt-stage-img--${displayedProject.imageFit}`}
                    {...displayedImage}
                    alt=""
                    width={960}
                    height={576}
                    style={{ objectPosition, filter: `url(#edges-${traceGradId})` }}
                  />
                </span>
                <input
                  type="range"
                  aria-label="Reveal blueprint"
                  aria-valuetext={`${split ?? 34}% blueprint`}
                  value={split ?? 34}
                  onChange={(event) => {
                    setPlaying(false);
                    setSplit(event.currentTarget.valueAsNumber);
                  }}
                />
                <span className="draft-rule" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="m9 7-5 5 5 5m6-10 5 5-5 5" />
                  </svg>
                </span>
              </span>
            )}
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

      {!single && (
        <div className="scene-controls">
          <button type="button" aria-label="Previous project" onClick={() => step(-1)}>←</button>
          <label>
            Choose project
            <select
              value={selectedSlug}
              onChange={(event) => {
                setPlaying(false);
                selectProject(event.target.value);
              }}
            >
              {items.map((item) => (
                <option key={item.slug} value={item.slug}>{item.name}</option>
              ))}
            </select>
          </label>
          <button type="button" aria-label="Next project" onClick={() => step(1)}>→</button>
          {!reducedMotion && (
            <button className="scene-play" aria-label={playing ? "Pause slideshow" : "Play slideshow"} type="button" onClick={() => {
                if (!playing) setSplit(null);
                setPlaying(!playing);
              }}>
              {playing ? "Pause slideshow" : "Play slideshow"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
