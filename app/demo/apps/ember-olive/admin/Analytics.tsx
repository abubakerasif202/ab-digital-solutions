"use client";

import { useState } from "react";
import { channelSplit, dailySeries, todayStats, topDishes } from "../orders";
import { store } from "../store";
import { sydneyParts } from "../time";
import { aud, audWhole, cx } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import a from "./admin.module.css";
import s from "../ui/shared.module.css";

interface Item {
  label: string;
  value: number;
  text: string;
}

const W = 24;

/** Hand-built SVG bar chart. Every bar is keyboard focusable and shows a tooltip on hover or focus. */
function BarChart({ items, name, accent }: { items: Item[]; name: string; accent?: number }) {
  const [tip, setTip] = useState<number | null>(null);
  const max = Math.max(1, ...items.map((i) => i.value));
  const step = Math.max(W, Math.floor(640 / items.length));
  const width = step * items.length;
  const shown = tip === null ? null : items[tip];
  return (
    <div className={a.chartWrap}>
      <svg viewBox={`0 0 ${width} 190`} className={a.chart} role="group" aria-label={name}>
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <line key={g} x1="0" x2={width} y1={150 - g * 130} y2={150 - g * 130} stroke="#3a352e" strokeDasharray="3 4" />
        ))}
        {items.map((it, i) => {
          const h = (it.value / max) * 130;
          return (
            <g key={i}>
              <rect x={i * step + step * 0.18} y={150 - h} width={step * 0.64} height={Math.max(1, h)} rx="4" fill={i === accent ? "#ff7a3d" : tip === i ? "#c9d98a" : "#a9bc6a"} />
              <text x={i * step + step / 2} y="172" textAnchor="middle" fontSize="12" fill="#b3aa96">
                {it.label}
              </text>
              <rect
                className={a.hit}
                x={i * step}
                y="0"
                width={step}
                height="180"
                tabIndex={0}
                role="img"
                aria-label={`${it.label}: ${it.text}`}
                onMouseEnter={() => setTip(i)}
                onMouseLeave={() => setTip(null)}
                onFocus={() => setTip(i)}
                onBlur={() => setTip(null)}
                data-testid={`bar-${i}`}
              />
            </g>
          );
        })}
      </svg>
      {shown && tip !== null && (
        <div className={a.tip} style={{ left: `${((tip + 0.5) / items.length) * 100}%`, top: `${(1 - shown.value / max) * 68}%` }} role="status">
          {shown.label}: {shown.text}
        </div>
      )}
    </div>
  );
}

export function Analytics() {
  const state = store.use();
  const now = useNow();
  const [days, setDays] = useState(14);
  const series = dailySeries(state, days, now);
  const today = todayStats(state, now);
  const split = channelSplit(series);
  const splitTotal = Math.max(1, split.reduce((n, c) => n + c.value, 0));
  const dishes = topDishes(state, days, 7);
  const topQty = Math.max(1, dishes[0]?.qty ?? 1);
  const total = series.reduce((n, d) => n + d.revenue, 0);
  const orders = series.reduce((n, d) => n + d.orders, 0);
  const hourItems: Item[] = [];
  for (let h = 12; h < 24; h += 1) hourItems.push({ label: String(h % 12 === 0 ? 12 : h % 12), value: today.hourlyRevenue[h] ?? 0, text: aud(today.hourlyRevenue[h] ?? 0) });
  const colours = ["#ff7a3d", "#a9bc6a", "#f0c14f"];

  return (
    <>
      <div className={a.head}>
        <div>
          <h1 className={a.h1}>
            Sales <em>analytics</em>
          </h1>
          <p className={a.sub}>Seeded history plus every order completed in this session.</p>
        </div>
        <div className={a.filters} role="group" aria-label="Date range">
          {[7, 14].map((d) => (
            <button key={d} type="button" className={cx(s.chip, days === d && s.chipOn)} aria-pressed={days === d} onClick={() => setDays(d)} data-testid={`range-${d}`}>
              Last {d} days
            </button>
          ))}
        </div>
      </div>
      <div className={cx(a.grid, a.g4)}>
        <section className={a.panel}>
          <h2>Revenue</h2>
          <div className={a.stat} data-testid="an-revenue">
            {audWhole(total)}
          </div>
        </section>
        <section className={a.panel}>
          <h2>Orders</h2>
          <div className={a.stat}>{orders}</div>
        </section>
        <section className={a.panel}>
          <h2>Average ticket</h2>
          <div className={a.stat}>{aud(orders ? total / orders : 0)}</div>
        </section>
        <section className={a.panel}>
          <h2>Today so far</h2>
          <div className={a.stat}>{aud(today.revenue)}</div>
        </section>
      </div>

      <section className={a.panel} aria-label="Revenue by day">
        <h2>Revenue by day</h2>
        <BarChart
          name={`Revenue for each of the last ${days} days`}
          accent={series.length - 1}
          items={series.map((d) => ({ label: String(sydneyParts(d.day).d), value: d.revenue, text: `${audWhole(d.revenue)} from ${d.orders} orders` }))}
        />
      </section>

      <div className={cx(a.grid, a.g2)}>
        <section className={a.panel} aria-label="Revenue by hour">
          <h2>Today by hour (12pm to midnight)</h2>
          <BarChart name="Revenue for each hour today" items={hourItems} />
        </section>
        <section className={a.panel} aria-label="Channel split">
          <h2>Channel split</h2>
          <div style={{ display: "flex", height: 22, borderRadius: 999, overflow: "hidden" }} role="img" aria-label={split.map((c) => `${c.channel} ${Math.round((c.value / splitTotal) * 100)} percent`).join(", ")}>
            {split.map((c, i) => (
              <div key={c.channel} style={{ width: `${(c.value / splitTotal) * 100}%`, background: colours[i] }} />
            ))}
          </div>
          <ul className={a.list}>
            {split.map((c, i) => (
              <li key={c.channel} className={a.feedItem}>
                <span>
                  <span className={a.sw} style={{ background: colours[i] }} />
                  {c.channel}
                </span>
                <span className={a.mono}>
                  {audWhole(c.value)} &middot; {Math.round((c.value / splitTotal) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className={a.panel} aria-label="Top dishes">
        <h2>Top dishes</h2>
        <ul className={a.list} data-testid="top-dishes">
          {dishes.map((d) => (
            <li key={d.id} className={a.bar}>
              <span>{d.name}</span>
              <div className={a.track} aria-hidden="true">
                <div className={a.fill} style={{ width: `${(d.qty / topQty) * 100}%` }} />
              </div>
              <span className={a.mono}>{d.qty}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
