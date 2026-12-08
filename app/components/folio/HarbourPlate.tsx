"use client";

import { useEffect, useRef } from "react";
import { whenIdle } from "../../lib/when-idle";

const base = "/cinematic/sydney-ruby-v3";

/** The photograph is the SSR/LCP surface. WebGL is an optional, post-paint enhancement. */
export function HarbourPlate() {
  const plate = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = plate.current;
    const image = poster.current;
    const layer = surface.current;
    if (!frame || !image || !layer || !("IntersectionObserver" in window) || !("ResizeObserver" in window)) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const compact = matchMedia("(max-width: 720px), (pointer: coarse)");
    const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean; effectiveType?: string } }).connection;
    let visible = false;
    let mounting = false;
    let disposed = false;
    let failed = false;
    let cancelIdle: (() => void) | undefined;
    let scene: { dispose: () => void; setVisible: (visible: boolean) => void } | undefined;

    const permitted = () => !motion.matches && !compact.matches && !connection?.saveData
      && !connection?.effectiveType?.endsWith("2g");
    const canDraw = () => permitted() && visible && !document.hidden;

    async function mount() {
      cancelIdle = undefined;
      mounting = true;
      try {
        await image!.decode();
        if (disposed || !canDraw()) return;
        const { mountHarbourScene } = await import("./harbour-scene");
        if (!disposed && canDraw()) scene = mountHarbourScene(frame!, layer!, image!);
      } catch {
        // A failed decode, import or GPU never removes the original photograph.
        failed = true;
      } finally {
        mounting = false;
      }
    }

    const reconcile = () => {
      if (!permitted()) {
        scene?.dispose();
        scene = undefined;
      }
      scene?.setVisible(canDraw());
      if (!canDraw()) {
        cancelIdle?.();
        cancelIdle = undefined;
      } else if (!scene && !cancelIdle && !mounting && !failed && document.readyState === "complete") {
        cancelIdle = whenIdle(() => { void mount(); });
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      reconcile();
    });
    observer.observe(frame);
    motion.addEventListener("change", reconcile);
    compact.addEventListener("change", reconcile);
    connection?.addEventListener("change", reconcile);
    document.addEventListener("visibilitychange", reconcile);
    window.addEventListener("load", reconcile, { once: true });
    return () => {
      disposed = true;
      cancelIdle?.();
      observer.disconnect();
      scene?.dispose();
      motion.removeEventListener("change", reconcile);
      compact.removeEventListener("change", reconcile);
      connection?.removeEventListener("change", reconcile);
      document.removeEventListener("visibilitychange", reconcile);
      window.removeEventListener("load", reconcile);
    };
  }, []);

  return (
    <div className="harbour-plate" ref={plate}>
      <picture>
        <source media="(max-width: 720px)" srcSet="/cinematic/sydney-plate-harbour-mobile.webp" />
        {/* The versioned WebPs are already encoded and art directed. No image-optimizer round trip. */}
        <img ref={poster} src={`${base}-poster.webp`} width={1600} height={900} fetchPriority="high" alt="" />
      </picture>
      <div className="harbour-optics" ref={surface} aria-hidden="true" />
    </div>
  );
}
