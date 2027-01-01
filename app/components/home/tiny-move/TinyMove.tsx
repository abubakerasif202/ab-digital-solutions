"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Play, Square } from "lucide-react";
import { DURATION, narrowGeometry, pose, wideGeometry, type Geometry, type Rect } from "./story";
import { Berry, Comic, Punnet, Truck, Tyre } from "./sprites";
import "./tiny-move.css";

type Status = "idle" | "playing" | "done" | "comic";

const stillPreferred = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.getAttribute("data-motion-paused") === "true";

/** Wraps the lead project gallery with a decorative, click-through SVG stage and its play control. */
export function TinyMove({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const frameRef = useRef(0);
  const geometryRef = useRef<{ g: Geometry; direction: 1 | -1 } | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  // The control sits straight after the first (Fresh Stop) card so phones can watch what they start.
  const [firstCard, ...otherCards] = Children.toArray(children);

  /** Paint one moment of the story by writing attributes directly: no React renders per frame. */
  const paint = useCallback((ms: number) => {
    const svg = svgRef.current;
    const measured = geometryRef.current;
    if (!svg || !measured) return;
    const { g, direction } = measured;
    const p = pose(ms, g, direction);
    const s = g.scale;
    const part = (name: string) => svg.querySelector<SVGElement>(`[data-part="${name}"]`)!;
    const place = (name: string, transform: string, opacity = 1) => {
      const node = part(name);
      node.setAttribute("transform", transform);
      node.setAttribute("opacity", String(opacity));
    };

    place("berry", `translate(${p.berry.x} ${p.berry.y}) scale(${s}) rotate(${p.berry.rotate}) scale(${2 - p.berry.squash} ${p.berry.squash})`);
    // While peeking, clip the half of the berry that sits behind the phone.
    part("berry-clip").setAttribute("clip-path", p.berry.peeking ? "url(#tiny-move-peek)" : "none");
    place("berry-shadow", `translate(${p.berry.x} ${g.ground}) scale(${(1.5 - p.shadow.size / 2) * s} ${s})`, p.shadow.size * 0.55);
    place("truck", `translate(${p.truck.x} ${p.truck.y}) scale(${s}) rotate(${p.truck.tilt} 120 0)`, p.truck.visible ? 1 : 0);
    part("truck-body").setAttribute("transform", `translate(0 ${p.truck.sink / s})`);
    svg.querySelectorAll('[data-part="spokes"]').forEach((node) => node.setAttribute("transform", `rotate(${p.truck.wheel})`));
    part("truck-lift").setAttribute("transform", `translate(0 ${p.truck.lift * 26})`);
    part("truck-lights").setAttribute("data-on", String(p.truck.reversing));
    place("tyre", `translate(${p.tyre.x} ${g.ground}) scale(${s}) scale(${p.tyre.squash} 1)`, p.tyre.visible ? 1 : 0);
    part("tyre-spin").setAttribute("transform", `rotate(${p.tyre.angle})`);
    place("punnet", `translate(${g.punnetX} ${g.ground}) scale(${s})`, p.punnet ? 1 : 0);
    const leafX = g.punnetX - 40 * s + Math.sin(p.leaf.progress * Math.PI * 3) * 14 * s;
    place("leaf", `translate(${leafX} ${g.ground - 120 * s + p.leaf.progress * 112 * s}) rotate(${p.leaf.progress * 210}) scale(${s})`, p.leaf.visible ? 1 : 0);
    place("caption", `translate(${p.truck.x + 75 * s} ${g.ground - 108 * s})`, p.caption ? 1 : 0);
    place("stamp", `translate(${g.punnetX} ${g.ground - 62 * s}) rotate(-8) scale(${1.6 - 0.6 * p.stamp})`, p.stamp);
  }, []);

  const measure = useCallback(() => {
    const gallery = galleryRef.current;
    const svg = svgRef.current;
    const pick = (name: string) => gallery?.querySelector<HTMLElement>(`[data-stage="${name}"]`);
    const fresh = pick("fresh");
    const phone = pick("phone");
    const mrk = pick("mrk");
    const tyres = pick("tyres");
    if (!gallery || !svg || !fresh || !phone || !mrk || !tyres) return false;
    const origin = gallery.getBoundingClientRect();
    const rect = (node: HTMLElement): Rect => {
      const b = node.getBoundingClientRect();
      return { x: b.left - origin.left, y: b.top - origin.top, w: b.width, h: b.height };
    };
    const [f, p, m, ty] = [fresh, phone, mrk, tyres].map(rect);
    // Side-by-side layouts use the cross-gallery story; stacked layouts keep it inside Fresh Stop.
    const wide = m.x > f.x + f.w - 1 && Math.abs(f.y + f.h - (ty.y + ty.h)) < 24;
    const g = wide ? wideGeometry(f, p, m, ty) : narrowGeometry(f, p);
    geometryRef.current = { g, direction: wide ? 1 : -1 };
    svg.setAttribute("viewBox", `0 0 ${origin.width} ${origin.height}`);

    const box = (r: Rect) => `M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}Z`;
    const areas = svg.querySelector<SVGPathElement>('[data-part="areas"]')!;
    // Artwork only, plus the gutter between the two columns, so nothing ever crosses a caption.
    const gutter = wide ? box({ x: f.x + f.w, y: f.y, w: ty.x - f.x - f.w, h: f.h }) : "";
    areas.setAttribute("d", wide ? box(f) + box(m) + box(ty) + gutter : box(f));
    const peek = svg.querySelector<SVGRectElement>('[data-part="peek"]')!;
    peek.setAttribute("x", String(wide ? g.phoneEdge : g.phoneEdge - 40));
    peek.setAttribute("y", "0");
    peek.setAttribute("width", "40");
    peek.setAttribute("height", String(origin.height));
    return true;
  }, []);

  const rest = useCallback(() => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    frameRef.current = 0;
    if (measure()) paint(0);
  }, [measure, paint]);

  /** The single exit path: stop button, offscreen, resize, motion off, hidden tab and unmount. */
  const stop = useCallback(() => {
    rest();
    setStatus((current) => (current === "playing" ? "idle" : current));
  }, [rest]);

  const play = () => {
    if (stillPreferred()) {
      setStatus((current) => (current === "comic" ? "idle" : "comic"));
      return;
    }
    if (status === "playing") return stop();
    rest();
    if (!geometryRef.current) return;
    let start: number | null = null;
    setStatus("playing");
    const tick = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      if (elapsed >= DURATION) {
        frameRef.current = 0;
        paint(0);
        setStatus("done");
        return;
      }
      paint(elapsed);
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const root = rootRef.current;
    const gallery = galleryRef.current;
    if (!root || !gallery) return;
    let size = "";
    const resize = new ResizeObserver(() => {
      const next = `${gallery.offsetWidth}x${gallery.offsetHeight}`;
      if (next === size) return;
      size = next;
      stop();
    });
    resize.observe(gallery);
    let teased = false;
    const visibility = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry.isIntersecting) return stop();
        if (!teased && entry.intersectionRatio > 0.3 && !stillPreferred()) {
          teased = true;
          root.setAttribute("data-tease", "");
        }
      },
      { threshold: [0, 0.35] },
    );
    visibility.observe(root);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onPause = () => { if (document.documentElement.getAttribute("data-motion-paused") === "true") stop(); };
    const onHidden = () => { if (document.hidden) stop(); };
    motion.addEventListener("change", stop);
    window.addEventListener("ab-motion-pause", onPause);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      resize.disconnect();
      visibility.disconnect();
      motion.removeEventListener("change", stop);
      window.removeEventListener("ab-motion-pause", onPause);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [stop]);

  const label = status === "playing" ? "Stop" : status === "done" ? "Replay the tiny move" : status === "comic" ? "Hide the tiny move" : "Play the tiny move";

  return (
    <div ref={rootRef} className="tiny-move" data-playing={status === "playing" || undefined}>
      <div ref={galleryRef} className="tiny-move-gallery work-lead">
        {firstCard}
        <div className="tiny-move-panel">
        <div className="tiny-move-controls">
          <button type="button" className="tiny-move-play" onClick={play} aria-describedby="tiny-move-description">
            {status === "playing" ? <Square size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
            <span>{label}</span>
          </button>
          <p id="tiny-move-description" className="sr-only">
            A short cartoon: one blueberry escapes from the Fresh Stop website, a tiny MRK removals truck moves it, and a spare tyre helps deliver it to a punnet.
          </p>
          <span className="sr-only" role="status">{status === "playing" ? "Playing the tiny move." : status === "done" ? "Delivered." : ""}</span>
        </div>
        {status === "comic" && <Comic />}
        </div>
        {otherCards}
        <svg ref={svgRef} className="tiny-move-stage" aria-hidden="true" focusable="false">
          <defs>
            <clipPath id="tiny-move-areas"><path data-part="areas" /></clipPath>
            <clipPath id="tiny-move-peek" clipPathUnits="userSpaceOnUse"><rect data-part="peek" /></clipPath>
          </defs>
          <g clipPath="url(#tiny-move-areas)">
            <g data-part="berry-shadow" opacity="0"><ellipse rx="13" ry="3.5" fill="#000" /></g>
            <g data-part="punnet" opacity="0"><Punnet /></g>
            <g data-part="truck" opacity="0"><Truck /></g>
            <g data-part="tyre" opacity="0"><Tyre /></g>
            <g data-part="berry-clip"><g data-part="berry" opacity="0"><g className="tiny-move-tease"><Berry /></g></g></g>
            <g data-part="leaf" opacity="0"><path d="M0 0c9-11 22-9 26-1C19 8 8 9 0 0Z" fill="#5c8f3c" /></g>
          </g>
          <g data-part="caption" opacity="0">
            <rect x="-82" y="-16" width="164" height="28" rx="4" fill="#faf9f6" stroke="#141413" strokeOpacity=".2" />
            <text textAnchor="middle" y="3" className="tiny-move-caption">One berry. Full service.</text>
          </g>
          <g data-part="stamp" opacity="0">
            <rect x="-52" y="-16" width="104" height="30" rx="4" fill="#faf9f6" stroke="#8c2f1d" strokeWidth="2.5" />
            <text textAnchor="middle" y="5" className="tiny-move-stamp">Delivered.</text>
          </g>
        </svg>
      </div>
    </div>
  );
}
