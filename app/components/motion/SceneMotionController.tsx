"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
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
 * Coordinates cinematic scene playback safely:
 * - Tracks scroll progress for the top ruby-to-gold bar (fallback when CSS scroll() isn't supported)
 * - Marks [data-scene] elements with data-in-view="true" so ambient loops pause off-screen
 * - Reveals [data-animate] elements once on scroll (with a safety timer so nothing stays hidden)
 * - Drives subtle GPU parallax (--scene-shift) only on the active visible scene
 * - Pauses all ambient motion when the tab is hidden or when the user toggles "Pause motion"
 */
export function SceneMotionController() {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotionSnapshot, getServerFalse);
  const [paused, setPaused] = useState(false);

  // Sync saved pause preference via async callback + track tab visibility.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        if (window.sessionStorage.getItem(STORAGE_KEY) === "1") {
          setPaused(true);
          document.documentElement.setAttribute("data-motion-paused", "true");
        }
      } catch {
        // Ignore blocked storage.
      }
    });

    const syncVisibility = () => {
      if (document.hidden) {
        document.documentElement.setAttribute("data-tab-hidden", "true");
      } else {
        document.documentElement.removeAttribute("data-tab-hidden");
      }
    };
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", syncVisibility);
      document.documentElement.removeAttribute("data-tab-hidden");
    };
  }, []);

  // Toggle global motion pause attribute and notify listeners (carousel/ticker).
  const togglePause = () => {
    setPaused((current) => {
      const next = !current;
      if (next) {
        document.documentElement.setAttribute("data-motion-paused", "true");
      } else {
        document.documentElement.removeAttribute("data-motion-paused");
      }
      try {
        window.sessionStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore blocked storage.
      }
      window.dispatchEvent(new CustomEvent("ab-motion-pause", { detail: { paused: next } }));
      return next;
    });
  };

  // Observe [data-scene] visibility, one-shot [data-animate] entrances, and scroll progress/parallax.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    const progressBar = document.querySelector<HTMLElement>(".scroll-progress-bar");
    const supportsScrollTimeline =
      typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("animation-timeline", "scroll()");

    // 1. Track which scenes are currently visible so ambient loops pause off-screen.
    const scenes = Array.from(document.querySelectorAll<HTMLElement>("[data-scene]"));
    const visibleScenes = new Set<HTMLElement>();
    let sceneObserver: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window && scenes.length > 0) {
      sceneObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const el = entry.target as HTMLElement;
            if (entry.isIntersecting) {
              el.setAttribute("data-in-view", "true");
              visibleScenes.add(el);
            } else {
              el.removeAttribute("data-in-view");
              visibleScenes.delete(el);
            }
          }
        },
        { rootMargin: "120px 0px 120px 0px", threshold: 0.01 },
      );
      scenes.forEach((scene) => sceneObserver?.observe(scene));
    } else {
      scenes.forEach((scene) => scene.setAttribute("data-in-view", "true"));
    }

    // 2. One-shot entrances for [data-animate] elements (content always visible if JS fails).
    const animTargets = Array.from(document.querySelectorAll<HTMLElement>("[data-animate]"));
    let animObserver: IntersectionObserver | null = null;
    let safetyTimer: number | null = null;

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
        { rootMargin: "0px 0px -6% 0px", threshold: 0.04 },
      );
      animTargets.forEach((target) => animObserver?.observe(target));

      // Safety net: ensure focus reveals immediately and no element can remain hidden if observer fails.
      const onFocusIn = (event: FocusEvent) => {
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

      // Clean up focus listener with observer.
      const prevDisconnect = animObserver.disconnect.bind(animObserver);
      animObserver.disconnect = () => {
        document.removeEventListener("focusin", onFocusIn);
        prevDisconnect();
      };
    }

    // 3. Scroll progress bar (JS fallback) + gentle scene parallax (--scene-shift) via passive rAF.
    let rafId = 0;
    const updateOnScroll = () => {
      rafId = 0;
      const scrollTop = window.scrollY;
      const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
      if (progressBar && !supportsScrollTimeline) {
        progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      if (mq.matches || root.getAttribute("data-motion-paused") === "true" || document.hidden) return;
      for (const scene of visibleScenes) {
        const rect = scene.getBoundingClientRect();
        const centerProgress = (rect.top + rect.height * 0.5 - window.innerHeight * 0.5) / Math.max(1, window.innerHeight);
        const clamped = Math.max(-1, Math.min(1, centerProgress));
        scene.style.setProperty("--scene-shift", `${(clamped * -18).toFixed(1)}px`);
      }
    };

    const scheduleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateOnScroll);
    };

    scheduleScroll();
    window.addEventListener("scroll", scheduleScroll, { passive: true });
    window.addEventListener("resize", scheduleScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (safetyTimer !== null) window.clearTimeout(safetyTimer);
      sceneObserver?.disconnect();
      animObserver?.disconnect();
      window.removeEventListener("scroll", scheduleScroll);
      window.removeEventListener("resize", scheduleScroll);
      for (const el of animTargets) el.removeAttribute("data-anim-state");
    };
  }, []);

  return (
    <>
      <div className="scroll-progress-track" aria-hidden="true">
        <div className="scroll-progress-bar" />
      </div>
      {!reducedMotion && (
        <button
          type="button"
          className="motion-pause-toggle"
          aria-pressed={paused}
          aria-label={paused ? "Resume background motion" : "Pause background motion"}
          onClick={togglePause}
        >
          {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
          <span>{paused ? "Resume motion" : "Pause motion"}</span>
        </button>
      )}
    </>
  );
}
