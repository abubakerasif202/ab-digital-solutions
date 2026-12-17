"use client";

import { useState } from "react";
import { suburbStats } from "../crm";
import type { AurelState } from "../types";
import { BarChart, LineChart } from "./charts";
import css from "./admin.module.css";

const WEEKS = ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"];
const num = (n: number) => String(Math.round(n));

export function Analytics({ state }: { state: AurelState }) {
  const [by, setBy] = useState<"suburb" | "listing">("suburb");
  const [metric, setMetric] = useState<"views" | "saves" | "enquiries">("views");
  const [listingId, setListingId] = useState(state.listings[0]?.id ?? "");
  const suburbs = suburbStats(state.listings);
  const chosen = state.listings.find((l) => l.id === listingId) ?? state.listings[0];
  const top = [...state.listings].sort((a, b) => b[metric] - a[metric]).slice(0, 8);

  return (
    <section className={css.pane} aria-labelledby="an-title">
      <div className={css.toolbar}>
        <h2 id="an-title" className={css.paneTitle}>
          Property analytics
        </h2>
        <div className={css.seg} role="group" aria-label="Group by">
          <button type="button" aria-pressed={by === "suburb"} onClick={() => setBy("suburb")} data-testid="an-by-suburb">By suburb</button>
          <button type="button" aria-pressed={by === "listing"} onClick={() => setBy("listing")} data-testid="an-by-listing">By listing</button>
        </div>
        <label className={css.inline}>
          <span>Metric</span>
          <select value={metric} onChange={(e) => setMetric(e.target.value as typeof metric)} data-testid="an-metric">
            <option value="views">Views</option>
            <option value="saves">Saves</option>
            <option value="enquiries">Enquiries</option>
          </select>
        </label>
      </div>
      {by === "suburb" ? (
        <div className={css.chartGrid}>
          <BarChart title={`${metric[0].toUpperCase()}${metric.slice(1)} by suburb`} format={num} summary={`${metric} for each suburb with listings`} data={[...suburbs].sort((a, b) => b[metric] - a[metric]).map((s) => ({ label: s.suburb, value: s[metric] }))} />
          <div className={css.tableWrap}>
            <table className={css.table}>
              <caption className={css.srOnly}>Suburb totals</caption>
              <thead><tr><th scope="col">Suburb</th><th scope="col">Listings</th><th scope="col">Views</th><th scope="col">Saves</th><th scope="col">Enquiries</th></tr></thead>
              <tbody>
                {suburbs.map((s) => (
                  <tr key={s.suburb}><th scope="row">{s.suburb}</th><td>{s.listings}</td><td>{s.views}</td><td>{s.saves}</td><td>{s.enquiries}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className={css.chartGrid}>
          <BarChart title={`Top listings by ${metric}`} format={num} summary={`Top eight listings by ${metric}`} data={top.map((l) => ({ label: l.address.split(" ").slice(1).join(" ") || l.address, value: l[metric] }))} />
          <div className={css.stack}>
            <label className={css.inline}>
              <span>Listing</span>
              <select value={chosen?.id} onChange={(e) => setListingId(e.target.value)} data-testid="an-listing">
                {state.listings.map((l) => <option key={l.id} value={l.id}>{l.address}, {l.suburb}</option>)}
              </select>
            </label>
            {chosen ? <LineChart title="Weekly views" labels={WEEKS} format={num} summary={`Weekly views for ${chosen.address} over eight weeks`} series={[{ name: "Views", values: chosen.weekly, colour: "var(--accent)" }]} /> : null}
          </div>
        </div>
      )}
    </section>
  );
}
