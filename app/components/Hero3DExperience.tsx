"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { HeroFallback } from "./HeroFallback";
import { selectHero3DMode, type Hero3DMode } from "./hero-3d-config";

const Hero3DCanvas = dynamic(
  () => import("./Hero3DCanvas").then((mod) => mod.Hero3DCanvas),
  { ssr: false },
);

class Hero3DBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/**
 * `fallback` replaces the static artwork shown on phones, with reduced motion,
 * on constrained devices and before the 3D scene is ready. Omit it to keep the approved image.
 */
export function Hero3DExperience({ fallback }: { fallback?: ReactNode } = {}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Hero3DMode>("fallback");

  useEffect(() => {
    const stage = stageRef.current?.parentElement;
    if (!stage) return;
    if (!("IntersectionObserver" in window) || !("ResizeObserver" in window)) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileQuery = window.matchMedia("(max-width: 720px)");
    const coarseQuery = window.matchMedia("(pointer: coarse)");
    const tabletQuery = window.matchMedia("(max-width: 1024px)");
    const connection = (navigator as Navigator & {
      connection?: EventTarget & { saveData?: boolean };
    }).connection;
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const idleWindow = window as typeof window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const rect = stage.getBoundingClientRect();
    let ready = false;
    let stageVisible = rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    let activated = false;

    const updateMode = () => {
      const next = selectHero3DMode({
        ready,
        stageVisible,
        documentHidden: document.hidden,
        activated,
        prefersReducedMotion: motionQuery.matches,
        isMobileViewport: mobileQuery.matches,
        isTabletViewport: tabletQuery.matches,
        isCoarsePointer: coarseQuery.matches,
        saveData: Boolean(connection?.saveData),
        hardwareConcurrency: navigator.hardwareConcurrency,
        deviceMemory,
      });
      if (next !== "fallback") activated = true;
      setMode(next);
    };

    const handlePointerIntent = (event: PointerEvent) => {
      if (ready || motionQuery.matches || mobileQuery.matches || coarseQuery.matches) return;
      const bounds = stage.getBoundingClientRect();
      if (
        event.clientX < bounds.left
        || event.clientX > bounds.right
        || event.clientY < bounds.top
        || event.clientY > bounds.bottom
      ) return;
      ready = true;
      updateMode();
    };

    const stageObserver = new IntersectionObserver(([entry]) => {
      stageVisible = entry.isIntersecting;
      updateMode();
    }, { threshold: 0 });
    stageObserver.observe(stage);

    window.addEventListener("pointermove", handlePointerIntent, { passive: true });
    document.addEventListener("visibilitychange", updateMode);

    const enable3D = () => {
      ready = true;
      updateMode();
    };

    motionQuery.addEventListener("change", updateMode);
    mobileQuery.addEventListener("change", updateMode);
    tabletQuery.addEventListener("change", updateMode);
    coarseQuery.addEventListener("change", updateMode);
    connection?.addEventListener?.("change", updateMode);

    let cancelDelay = () => {};
    if (idleWindow.requestIdleCallback) {
      const idleId = idleWindow.requestIdleCallback(enable3D, { timeout: 1200 });
      cancelDelay = () => idleWindow.cancelIdleCallback?.(idleId);
    } else {
      const timer = window.setTimeout(enable3D, 400);
      cancelDelay = () => window.clearTimeout(timer);
    }

    return () => {
      cancelDelay();
      stageObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerIntent);
      document.removeEventListener("visibilitychange", updateMode);
      motionQuery.removeEventListener("change", updateMode);
      mobileQuery.removeEventListener("change", updateMode);
      tabletQuery.removeEventListener("change", updateMode);
      coarseQuery.removeEventListener("change", updateMode);
      connection?.removeEventListener?.("change", updateMode);
    };
  }, []);

  const resolvedFallback = fallback ?? <HeroFallback />;

  return (
    <div ref={stageRef} className="hero-3d-bg-wrap" aria-hidden="true">
      {mode === "fallback" ? resolvedFallback : (
        <Hero3DBoundary fallback={resolvedFallback}>
          <Hero3DCanvas quality={mode} fallback={resolvedFallback} />
        </Hero3DBoundary>
      )}
    </div>
  );
}
