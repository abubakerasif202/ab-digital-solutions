"use client";

import { memo, useEffect, useState, useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";

const STORAGE_KEY = "ab-motion-paused";

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerFalse() {
  return false;
}

/**
 * Coordinates cinematic scene playback with zero scroll-jank:
 * - Uses one shared IntersectionObserver across [data-scene] so looping
 *   animations run strictly while their section is on screen.
 * - Uses one shared IntersectionObserver for one-shot [data-animate] reveals
 *   (content always remains visible if JS or animations fail).
 * - Pauses all ambient loops when the tab is hidden or when motion is paused.
 * - Uses pure CSS scroll() timeline for the ruby-to-gold progress bar when
 *   supported, attaching zero JS scroll listeners in modern browsers.
 */
export const SceneMotionController = memo(function SceneMotionController() {
  // Sync saved pause preference via async callback + track tab visibility.
  useEffect(() => {
    const syncVisibility = () => {
      if (document.hidden) {
        document.documentElement.setAttribute("data-tab-hidden", "true");
      } else {
        document.documentElement.removeAttribute("data-tab-hidden");
      }
    };
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);

    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") {
        document.documentElement.setAttribute("data-motion-paused", "true");
        window.dispatchEvent(new CustomEvent("ab-motion-pause", { detail: { paused: true } }));
      }
    } catch {
      // Ignore blocked storage.
    }

    return () => {
      document.removeEventListener("visibilitychange", syncVisibility);
      document.documentElement.removeAttribute("data-tab-hidden");
    };
  }, []);

  // Observe [data-scene] visibility, one-shot [data-animate] entrances, and fallback progress bar.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    const progressBar = document.querySelector<HTMLElement>(".scroll-progress-bar");
    const supportsScrollTimeline =
      typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("animation-timeline", "scroll()");

    // 1. One shared IntersectionObserver: looping animations run ONLY while their section/card is on screen.
    const scenes = Array.from(document.querySelectorAll<HTMLElement>("[data-scene], [data-scene-item]"));
    let sceneObserver: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window && scenes.length > 0) {
      sceneObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const el = entry.target as HTMLElement;
            if (entry.isIntersecting) el.setAttribute("data-in-view", "true");
            else el.removeAttribute("data-in-view");
          }
        },
        { rootMargin: "0px 0px 0px 0px", threshold: 0.01 },
      );
      scenes.forEach((scene) => sceneObserver?.observe(scene));
    } else {
      scenes.forEach((scene) => scene.setAttribute("data-in-view", "true"));
    }

    // 2. One-shot entrances for [data-animate] elements (always visible if JS fails).
    const animTargets = Array.from(document.querySelectorAll<HTMLElement>("[data-animate]"));
    let animObserver: IntersectionObserver | null = null;
    let safetyTimer: number | null = null;
    let onFocusIn: ((event: FocusEvent) => void) | null = null;

    if (!mq.matches && "IntersectionObserver" in window && animTargets.length > 0) {
      const reveal = (el: HTMLElement) => {
        el.setAttribute("data-anim-state", "visible");
        animObserver?.unobserve(el);
      };

      const armed = new Set<HTMLElement>();
      animObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const el = entry.target as HTMLElement;
            if (!armed.has(el)) {
              armed.add(el);
              const rect = entry.boundingClientRect;
              const alreadyOnScreen =
                entry.isIntersecting || (rect.height > 0 && rect.top < window.innerHeight * 0.94);
              if (alreadyOnScreen || el.contains(document.activeElement)) {
                reveal(el);
                continue;
              }
              el.setAttribute("data-anim-state", "ready");
              continue;
            }
            if (entry.isIntersecting) reveal(el);
          }
        },
        { rootMargin: "0px 0px -4% 0px", threshold: 0.02 },
      );
      animTargets.forEach((target) => animObserver?.observe(target));

      onFocusIn = (event: FocusEvent) => {
        const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-animate]") : null;
        if (target && target.getAttribute("data-anim-state") === "ready") reveal(target);
      };
      document.addEventListener("focusin", onFocusIn);

      safetyTimer = window.setTimeout(() => {
        for (const el of animTargets) {
          if (el.getAttribute("data-anim-state") === "ready") {
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight * 1.1) reveal(el);
          }
        }
      }, 2500);
    }

    // 3. Scroll progress fallback ONLY when CSS scroll() timeline is unsupported.
    let rafId = 0;
    let detachFallback: (() => void) | null = null;
    if (progressBar && !supportsScrollTimeline) {
      const updateProgress = () => {
        rafId = 0;
        const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
        const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      };
      const schedule = () => {
        if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
      };
      updateProgress();
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule, { passive: true });
      detachFallback = () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        window.removeEventListener("scroll", schedule);
        window.removeEventListener("resize", schedule);
      };
    }

    return () => {
      if (safetyTimer !== null) window.clearTimeout(safetyTimer);
      if (onFocusIn) document.removeEventListener("focusin", onFocusIn);
      sceneObserver?.disconnect();
      animObserver?.disconnect();
      detachFallback?.();
      for (const el of animTargets) el.removeAttribute("data-anim-state");
    };
  }, []);

  return (
    <div className="scroll-progress-track" aria-hidden="true">
      <div className="scroll-progress-bar" />
    </div>
  );
});

/**
 * Shared inline "Pause motion" button placed cleanly in the footer (and/or controls)
 * so it never overlaps page content or carousel controls at any viewport width.
 */
export function MotionPauseButton({ className = "motion-pause-inline" }: { className?: string }) {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotionSnapshot, getServerFalse);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const sync = (event?: Event) => {
      const custom = event as CustomEvent<{ paused?: boolean }> | undefined;
      const isPaused = custom?.detail?.paused ?? document.documentElement.getAttribute("data-motion-paused") === "true";
      setPaused(isPaused);
    };
    const frame = window.requestAnimationFrame(() => sync());
    window.addEventListener("ab-motion-pause", sync);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("ab-motion-pause", sync);
    };
  }, []);

  if (reducedMotion) return null;

  const toggle = () => {
    const next = !paused;
    setPaused(next);
    if (next) document.documentElement.setAttribute("data-motion-paused", "true");
    else document.documentElement.removeAttribute("data-motion-paused");
    try {
      window.sessionStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Ignore blocked storage.
    }
    window.dispatchEvent(new CustomEvent("ab-motion-pause", { detail: { paused: next } }));
  };

  return (
    <button
      type="button"
      className={className}
      aria-pressed={paused}
      onClick={toggle}
    >
      {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
      <span>{paused ? "Resume motion" : "Pause motion"}</span>
    </button>
  );
}
