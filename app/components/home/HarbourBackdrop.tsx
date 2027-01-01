"use client";

import { useEffect, useRef, useState } from "react";
import { MotionPauseButton } from "../motion/SceneMotionController";

/** Points along the bridge deck in the harbour photograph's own 1920 x 868 coordinates. */
const deckLights = [
  [318, 258], [394, 266], [470, 276], [546, 286], [622, 294], [698, 303],
  [774, 312], [850, 323], [926, 334], [1002, 346], [1078, 359], [1146, 374],
] as const;

/**
 * Sydney harbour behind the hero: warming bridge lights, one ferry, a replay control and a few pixels of
 * pointer parallax. Purely decorative apart from the button; the photograph is the finished state.
 */
export function HarbourBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  const [voyage, setVoyage] = useState(0);

  useEffect(() => {
    const hero = ref.current?.parentElement;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!hero) return;
    let frame = 0;
    let next = { x: 0, y: 0 };
    const apply = () => {
      frame = 0;
      hero.style.setProperty("--tilt-x", next.x.toFixed(3));
      hero.style.setProperty("--tilt-y", next.y.toFixed(3));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(apply); };
    const move = (event: PointerEvent) => {
      if (!fine.matches || document.documentElement.hasAttribute("data-motion-paused")) return;
      const box = hero.getBoundingClientRect();
      next = { x: ((event.clientX - box.left) / box.width) * 2 - 1, y: ((event.clientY - box.top) / box.height) * 2 - 1 };
      schedule();
    };
    const leave = () => { next = { x: 0, y: 0 }; schedule(); };
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={ref} className="harbour-backdrop">
      <div className="harbour-plate" aria-hidden="true">
        <picture>
          <source media="(max-width: 960px)" srcSet="/cinematic/sydney-plate-harbour-mobile.webp" />
          {/* A plain img: pre-sized art direction, preloaded in agency-home. */}
          <img src="/cinematic/sydney-plate-harbour.webp" alt="" width={1920} height={868} fetchPriority="high" />
        </picture>
        <svg viewBox="0 0 1920 868" preserveAspectRatio="none" focusable="false">
          <g className="harbour-lights">
            {deckLights.map(([x, y], index) => (
              <circle key={x} cx={x} cy={y} r="7" style={{ animationDelay: `${150 + index * 75}ms` }} />
            ))}
          </g>
          <g className="harbour-reflections">
            {deckLights.filter((_, index) => index % 2 === 0).map(([x], index) => (
              <rect key={x} x={x - 3} y={505} width="6" height={70 + (index % 3) * 22} rx="3" style={{ animationDelay: `${500 + index * 130}ms` }} />
            ))}
          </g>
          {/* Keyed so the replay control restarts the crossing. */}
          <g key={voyage} className="harbour-ferry">
            <g transform="translate(0 566)">
              <path d="M-170 16H-10M-210 26H-40" className="harbour-wake" />
              <path d="M0 0H112L96 22H12Z" fill="#1f5b46" />
              <path d="M14-20H92V0H14Z" fill="#f1e7cf" />
              <path d="M22-14h8v8h-8zM38-14h8v8h-8zM54-14h8v8h-8zM70-14h8v8h-8z" fill="#3b2f1e" />
              <path d="M44-34H64V-20H44Z" fill="#c9a259" />
              {voyage > 0 && (
                <g transform="translate(84 -40)">
                  <rect width="26" height="20" fill="#b98a4a" stroke="#5d421f" strokeWidth="2" />
                  <text x="13" y="15" textAnchor="middle" fontSize="12" fontWeight="800" fill="#141413">AB</text>
                </g>
              )}
            </g>
          </g>
        </svg>
      </div>
      <div className="harbour-controls">
      <MotionPauseButton className="motion-pause-inline harbour-motion" />
      <button type="button" className="harbour-replay" onClick={() => setVoyage((value) => value + 1)}>
        Replay harbour
      </button></div>
    </div>
  );
}
