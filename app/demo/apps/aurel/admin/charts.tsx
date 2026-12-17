"use client";

import { useState } from "react";
import css from "./charts.module.css";

const W = 600;
const H = 240;
const PAD = { l: 44, r: 12, t: 12, b: 36 };

interface BarDatum {
  label: string;
  value: number;
  colour?: string;
}

interface BarProps {
  data: BarDatum[];
  format: (n: number) => string;
  title: string;
  /** Accessible summary of what the chart shows. */
  summary: string;
}

function ticks(max: number): number[] {
  return [0, 0.5, 1].map((t) => max * t);
}

/** Vertical bar chart. Hover or focus a bar to read its value. */
export function BarChart({ data, format, title, summary }: BarProps) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const band = (W - PAD.l - PAD.r) / Math.max(1, data.length);
  const y = (v: number) => H - PAD.b - (v / max) * (H - PAD.t - PAD.b);
  const shown = active === null ? null : data[active];
  return (
    <figure className={css.chart}>
      <figcaption className={css.title}>{title}</figcaption>
      <p className={css.readout} aria-live="polite">
        {shown ? `${shown.label}: ${format(shown.value)}` : "Hover or focus a bar for the value."}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={summary}>
        {ticks(max).map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className={css.grid} />
            <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end" className={css.axis}>
              {format(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const bw = Math.min(46, band * 0.62);
          const x = PAD.l + band * i + (band - bw) / 2;
          return (
            <g key={d.label} tabIndex={0} role="img" aria-label={`${d.label}: ${format(d.value)}`} className={css.bar} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
              <rect x={PAD.l + band * i} y={PAD.t} width={band} height={H - PAD.t - PAD.b} fill="transparent" />
              <rect x={x} y={y(d.value)} width={bw} height={Math.max(1, H - PAD.b - y(d.value))} fill={d.colour ?? "var(--accent)"} opacity={active === null || active === i ? 1 : 0.45} rx="1" />
              <text x={x + bw / 2} y={H - 14} textAnchor="middle" className={css.axis}>
                {d.label.length > 9 ? `${d.label.slice(0, 8)}.` : d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

interface Series {
  name: string;
  values: number[];
  colour: string;
}

interface LineProps {
  labels: string[];
  series: Series[];
  format: (n: number) => string;
  title: string;
  summary: string;
}

/** Multi-series line chart with a shared hover and focus readout per x position. */
export function LineChart({ labels, series, format, title, summary }: LineProps) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const steps = Math.max(1, labels.length - 1);
  const x = (i: number) => PAD.l + (i / steps) * (W - PAD.l - PAD.r);
  const y = (v: number) => H - PAD.b - (v / max) * (H - PAD.t - PAD.b);
  return (
    <figure className={css.chart}>
      <figcaption className={css.title}>{title}</figcaption>
      <p className={css.readout} aria-live="polite">
        {active === null ? "Hover or focus the chart for values." : `${labels[active]}: ${series.map((s) => `${s.name} ${format(s.values[active])}`).join(", ")}`}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={summary}>
        {ticks(max).map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className={css.grid} />
            <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end" className={css.axis}>
              {format(t)}
            </text>
          </g>
        ))}
        {series.map((s) => (
          <polyline key={s.name} fill="none" stroke={s.colour} strokeWidth="2.5" strokeLinejoin="round" points={s.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} />
        ))}
        {active !== null ? <line x1={x(active)} x2={x(active)} y1={PAD.t} y2={H - PAD.b} className={css.cursor} /> : null}
        {active !== null ? series.map((s) => <circle key={s.name} cx={x(active)} cy={y(s.values[active])} r="4.5" fill={s.colour} stroke="var(--panel)" strokeWidth="2" />) : null}
        {labels.map((label, i) => (
          <g key={label} tabIndex={0} role="img" aria-label={`${label}: ${series.map((s) => `${s.name} ${format(s.values[i])}`).join(", ")}`} className={css.bar} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
            <rect x={x(i) - (W - PAD.l - PAD.r) / steps / 2} y={PAD.t} width={(W - PAD.l - PAD.r) / steps} height={H - PAD.t - PAD.b} fill="transparent" />
            <text x={x(i)} y={H - 14} textAnchor="middle" className={css.axis}>
              {label}
            </text>
          </g>
        ))}
      </svg>
      <ul className={css.legend}>
        {series.map((s) => (
          <li key={s.name}>
            <span style={{ background: s.colour }} aria-hidden="true" /> {s.name}
          </li>
        ))}
      </ul>
    </figure>
  );
}
