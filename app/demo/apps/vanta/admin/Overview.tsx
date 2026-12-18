"use client";

import { Amount } from "../../../_shared/Amount";

import { useMemo, useState } from "react";
import { aud, audWhole, count, dateTimeOf, percent } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import { useApp } from "../ctx";
import { analytics, insights } from "../logic";
import { patch } from "../store";
import type { Kpi, VantaState } from "../types";
import ui from "../ui/ui.module.css";
import { Breakdowns } from "./Breakdowns";
import { Chart, SERIES } from "./Chart";
import type { SeriesKey } from "./Chart";
import styles from "./admin.module.css";

interface Props { state: VantaState; onOpenOrder: (id: string) => void; goTab: (tab: string) => void }

function KpiCell({ id, label, kpi, format, inverse }: { id: string; label: string; kpi: Kpi; format: (n: number) => string; inverse?: boolean }) {
  const d = kpi.delta;
  const tone = d === null || Math.abs(d) < 0.5 ? "flat" : (d > 0) !== Boolean(inverse) ? "up" : "down";
  return (
    <div className={styles.kpi} data-testid={`kpi-${id}`}>
      <span className={styles.kpiLabel}>{label}</span>
      <span className={styles.kpiValue} data-testid={`kpi-${id}-value`}>{id === "aov" ? <Amount value={kpi.value} /> : format(kpi.value)}</span>
      <span className={styles.delta} data-tone={tone}>{d === null ? "No prior period" : `${d > 0 ? "▲" : d < 0 ? "▼" : "■"} ${Math.abs(d).toFixed(1)}% vs previous`}</span>
    </div>
  );
}

export function Overview({ state, onOpenOrder, goTab }: Props) {
  const { track } = useApp();
  const now = Math.floor(useNow() / 60000) * 60000;
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [series, setSeries] = useState<SeriesKey[]>(["revenue"]);
  const [compare, setCompare] = useState(false);
  const [asTable, setAsTable] = useState(false);
  const a = useMemo(() => (now ? analytics(state, range, now) : null), [state, range, now]);
  const tips = useMemo(() => (now ? insights(state, now) : []), [state, now]);
  if (!a) return null;
  const highlight = state.highlightOrderId ? state.orders.find((o) => o.id === state.highlightOrderId) : null;
  const recent = state.orders.slice(-8).reverse();
  const today = a.days[a.days.length - 1];

  const toggleSeries = (key: SeriesKey) => setSeries((cur) => (cur.includes(key) ? (cur.length > 1 ? cur.filter((k) => k !== key) : cur) : [...cur, key]));

  return (
    <div className={styles.shell}>
      <div className={styles.pageHead}><div><p className={ui.eyebrow}>Command centre</p><h1>Business overview</h1></div></div>

      {highlight ? (
        <div className={styles.newOrder} role="status" data-testid="new-order-card">
          <span className={`${ui.badge} ${ui.badgeSolid}`}>New order</span>
          <p><b>{highlight.id}</b> from {highlight.name} for <b>{aud(highlight.total)}</b> has just joined the books. Revenue, stock and the chart below already include it.</p>
          <button type="button" className={ui.btn} onClick={() => onOpenOrder(highlight.id)} data-testid="open-new-order">Open order</button>
          <button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => patch((s) => ({ ...s, highlightOrderId: null }))}>Dismiss</button>
        </div>
      ) : null}

      <section className={styles.kpis} aria-label="Key figures">
        <KpiCell id="revenue" label="Revenue" kpi={a.kpis.revenue} format={audWhole} />
        <KpiCell id="orders" label="Orders" kpi={a.kpis.orders} format={count} />
        <KpiCell id="aov" label="Avg order" kpi={a.kpis.aov} format={aud} />
        <KpiCell id="conversion" label="Conversion" kpi={a.kpis.conversion} format={(n) => percent(n, 2)} />
        <KpiCell id="units" label="Units sold" kpi={a.kpis.units} format={count} />
        <KpiCell id="refunds" label="Refund rate" kpi={a.kpis.refundRate} format={(n) => percent(n, 1)} inverse />
      </section>
      <p className={ui.hint} style={{ marginTop: "-0.5rem" }}>Last {range} days, net of refunds and cancellations, GST included. Today so far: {count(today.orders)} orders, {audWhole(today.revenue)}.</p>

      <div className={styles.board}>
        <section className={`${styles.panel} ${styles.span8}`} aria-labelledby="chart-h">
          <div className={styles.chartHead}>
            <h2 id="chart-h">Sales over time</h2>
            <div className={styles.chartCtl}>
              <div role="group" aria-label="Date range" className={styles.stateGroup}>
                {([7, 30, 90] as const).map((r) => <button key={r} type="button" className={ui.chip} aria-pressed={range === r} onClick={() => { setRange(r); track("feature", "chart-range"); }} data-testid={`range-${r}`}>{r} days</button>)}
              </div>
              <button type="button" className={ui.chip} aria-pressed={compare} onClick={() => { setCompare((v) => !v); track("feature", "chart-compare"); }} data-testid="compare-toggle">Compare previous</button>
              <button type="button" className={ui.chip} aria-pressed={asTable} onClick={() => { setAsTable((v) => !v); track("feature", "chart-table"); }} data-testid="table-toggle">{asTable ? "Show chart" : "Show data table"}</button>
            </div>
          </div>
          <div role="group" aria-label="Series" className={styles.stateGroup}>
            {SERIES.map((s) => <button key={s.key} type="button" className={ui.chip} aria-pressed={series.includes(s.key)} onClick={() => toggleSeries(s.key)} data-testid={`series-${s.key}`}><i style={{ width: 10, height: 10, borderRadius: "50%", background: s.colour, display: "inline-block" }} />{s.label}</button>)}
          </div>
          {asTable ? (
            <div className={styles.tableScroll} data-testid="chart-table">
              <table className={ui.table}>
                <caption className={ui.srOnly}>Daily sales for the last {range} days</caption>
                <thead><tr><th scope="col">Day</th><th scope="col" className={ui.num}>Revenue</th><th scope="col" className={ui.num}>Orders</th><th scope="col" className={ui.num}>Avg order</th>{compare ? <th scope="col" className={ui.num}>Prev. revenue</th> : null}</tr></thead>
                <tbody>{[...a.days].reverse().map((d, i) => <tr key={d.ts}><th scope="row">{new Date(d.ts).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" })}</th><td className={ui.num}>{aud(d.revenue)}</td><td className={ui.num}>{d.orders}</td><td className={ui.num}>{d.orders ? aud(d.aov) : "n/a"}</td>{compare ? <td className={ui.num}>{aud(a.previous[a.previous.length - 1 - i]?.revenue ?? 0)}</td> : null}</tr>)}</tbody>
              </table>
            </div>
          ) : <Chart days={a.days} previous={a.previous} series={series} compare={compare} />}
          <div className={styles.legend}>
            {SERIES.filter((s) => series.includes(s.key)).map((s) => <span key={s.key}><i style={{ borderColor: s.colour, borderTopStyle: s.dash ? "dashed" : "solid" }} />{s.label}</span>)}
            {compare ? <span><i style={{ borderColor: "rgba(242,242,240,0.4)", borderTopStyle: "dotted" }} />Previous {range} days</span> : null}
          </div>
        </section>

        <section className={`${styles.panel} ${styles.span4}`} aria-labelledby="ins-h">
          <h2 id="ins-h">Insights</h2>
          <ul className={styles.insights} data-testid="insights">
            {tips.slice(0, 7).map((t) => <li key={t.id} className={styles.insight} data-tone={t.tone} data-testid={`insight-${t.id}`}><b>{t.headline}</b><p>{t.detail}</p></li>)}
          </ul>
          <button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => goTab("inventory")}>Review inventory</button>
        </section>

        <Breakdowns analytics={a} />

        <section className={`${styles.panel} ${styles.span12}`} aria-labelledby="rec-h">
          <h2 id="rec-h">Latest orders</h2>
          <div className={ui.tableWrap}>
            <table className={`${ui.table} ${ui.stack}`}>
              <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Placed</th><th scope="col">Status</th><th scope="col" className={ui.num}>Total</th></tr></thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className={o.id === state.highlightOrderId ? ui.hl : undefined} data-testid={`recent-${o.id}`}>
                    <td data-label="Order"><button type="button" className={ui.rowBtn} onClick={() => onOpenOrder(o.id)}>{o.id}</button></td>
                    <td data-label="Customer">{o.name}</td>
                    <td data-label="Placed">{dateTimeOf(o.placedAt)}</td>
                    <td data-label="Status"><span className={ui.badge}>{o.status}</span></td>
                    <td data-label="Total" className={ui.num}>{aud(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
