"use client";

import { useEffect, useRef } from "react";

export function HarbourFerry() {
  const water = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const lane = water.current;
    if (!lane || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Observe the strip of water, not the much taller skyline above it.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.6) return;
      observer.disconnect();
      lane.dataset.crossing = "true";
    }, { threshold: 0.6 });
    observer.observe(lane);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="noir-bridge" aria-hidden="true">
      <div className="harbour-water" ref={water}>
        <svg className="harbour-ferry" viewBox="0 0 84 30" fill="currentColor">
          <path d="M16 17h53l11-3-8 9H24Z" />
          <path d="M24 15l4-7h32l5 7ZM43 7l2-5h10l3 5Z" />
          <path stroke="var(--ink)" strokeWidth="3" strokeDasharray="4 2" d="M29 12h31" />
          <path stroke="currentColor" fill="none" d="M2 24h33m-24 3h10m14-1h29m-22 3h12m14-4 12-2" />
        </svg>
      </div>
    </div>
  );
}
