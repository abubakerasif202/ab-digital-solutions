"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { aud, audWhole, count, dayOf } from "../../../_shared/format";
import type { DayPoint } from "../types";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";

export type SeriesKey = "revenue" | "orders" | "aov";
export const SERIES: { key: SeriesKey; label: string; colour: string; dash?: string; fmt: (n: number) => string }[] = [
  { key: "revenue", label: "Revenue", colour: "#f2f2f0", fmt: (n) => audWhole(n) },
  { key: "orders", label: "Orders", colour: "#9db4ff", dash: "5 4", fmt: (n) => count(n) },
  { key: "aov", label: "Avg order value", colour: "#ff7a4d", fmt: (n) => aud(n) },
];

interface Props { days: DayPoint[]; previous: DayPoint[]; series: SeriesKey[]; compare: boolean }

const H = 280;
const PAD = { l: 8, r: 8, t: 14, b: 26 };

/** Revenue, orders and average order value over time. Hand-built SVG with a pointer and keyboard crosshair. */
export function Chart({ days, previous, series, compare }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  const [idx, setIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => { const width = entries[0]?.contentRect.width; if (width) setW(Math.floor(width)); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = days.length;
  const plotW = Math.max(40, w - PAD.l - PAD.r);
  const plotH = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (n <= 1 ? 0 : (i / (n - 1)) * plotW);

  const scaled = series.map((key) => {
    const meta = SERIES.find((s) => s.key === key)!;
    const cur = days.map((d) => d[key]);
    const prev = previous.map((d) => d[key]);
    const max = Math.max(1, ...cur, ...(compare ? prev : []));
    const y = (v: number) => PAD.t + plotH - (v / max) * plotH;
    const line = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
    return { meta, cur, prev, y, path: line(cur), prevPath: line(prev), max };
  });

  const first = scaled[0];
  const area = first ? `${first.path} L${x(n - 1).toFixed(1)} ${H - PAD.b} L${x(0).toFixed(1)} ${H - PAD.b} Z` : "";
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - r.left - PAD.l) / plotW;
    setIdx(Math.max(0, Math.min(n - 1, Math.round(rel * (n - 1)))));
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "PageDown" ? 7 : e.key === "PageUp" ? -7 : 0;
    if (step) { e.preventDefault(); setIdx((i) => Math.max(0, Math.min(n - 1, (i ?? n - 1) + step))); }
    else if (e.key === "Home") { e.preventDefault(); setIdx(0); }
    else if (e.key === "End") { e.preventDefault(); setIdx(n - 1); }
    else if (e.key === "Escape") setIdx(null);
  };

  const point = idx !== null ? days[idx] : null;
  const summary = point && idx !== null
    ? `${dayOf(point.ts)}: ${scaled.map((s) => `${s.meta.label} ${s.meta.fmt(s.cur[idx])}`).join(", ")}${compare && previous[idx] ? `. Previous period ${scaled.map((s) => s.meta.fmt(s.prev[idx])).join(", ")}` : ""}`
    : "";
  const ticks = (w < 320 ? [0, Math.floor((n - 1) / 2), n - 1] : [0, Math.floor((n - 1) / 3), Math.floor(((n - 1) * 2) / 3), n - 1]).filter((v, i, a) => a.indexOf(v) === i);
  const tipLeft = idx === null ? 0 : Math.min(Math.max(x(idx) + 12, 0), Math.max(0, w - 170));

  return (
    <div ref={box} className={styles.chartBox}>
      <div
        className={`${styles.chartFocus}`}
        tabIndex={0}
        role="group"
        aria-label="Sales chart. Use left and right arrow keys to move through the days, Home and End to jump."
        onPointerMove={move}
        onPointerLeave={() => setIdx(null)}
        onKeyDown={key}
        onFocus={() => setIdx((i) => i ?? n - 1)}
        onBlur={() => setIdx(null)}
        data-testid="sales-chart"
      >
        <svg key={series.join("-") + n + String(compare)} className={styles.chart} width={w} height={H} role="img" aria-label={`Line chart of ${series.map((s) => s.toString()).join(", ")} over ${n} days`}>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={PAD.l} x2={w - PAD.r} y1={PAD.t + plotH * f} y2={PAD.t + plotH * f} stroke="rgba(242,242,240,0.08)" />)}
          {first ? <path d={area} fill="url(#vanta-area)" /> : null}
          <defs><linearGradient id="vanta-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2f2f0" stopOpacity="0.16" /><stop offset="1" stopColor="#f2f2f0" stopOpacity="0" /></linearGradient></defs>
          {compare ? scaled.map((s) => <path key={`p-${s.meta.key}`} d={s.prevPath} fill="none" stroke={s.meta.colour} strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="2 4" />) : null}
          {scaled.map((s) => <path key={s.meta.key} d={s.path} fill="none" stroke={s.meta.colour} strokeWidth="2" strokeDasharray={s.meta.dash} strokeLinejoin="round" strokeLinecap="round" />)}
          {ticks.map((i) => <text key={i} className={styles.axis} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{dayOf(days[i].ts)}</text>)}
          {idx !== null ? (
            <g>
              <line x1={x(idx)} x2={x(idx)} y1={PAD.t} y2={H - PAD.b} stroke="rgba(242,242,240,0.5)" />
              {scaled.map((s) => <circle key={s.meta.key} cx={x(idx)} cy={s.y(s.cur[idx])} r="4.5" fill="#0b0b0c" stroke={s.meta.colour} strokeWidth="2" />)}
            </g>
          ) : null}
        </svg>
        {point && idx !== null ? (
          <div className={styles.tip} style={{ left: tipLeft }} aria-hidden="true" data-testid="chart-tip">
            <b>{dayOf(point.ts)}</b>
            {scaled.map((s) => <span key={s.meta.key}><span style={{ color: s.meta.colour }}>{s.meta.label}</span> {s.meta.fmt(s.cur[idx])}</span>)}
            {compare && previous[idx] ? <b>Previous: {scaled.map((s) => s.meta.fmt(s.prev[idx])).join(" · ")}</b> : null}
          </div>
        ) : null}
      </div>
      <p className={ui.srOnly} aria-live="polite">{summary}</p>
    </div>
  );
}
