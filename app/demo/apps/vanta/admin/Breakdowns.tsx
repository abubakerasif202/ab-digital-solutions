"use client";

import { audWhole } from "../../../_shared/format";
import type { Analytics } from "../types";
import styles from "./admin.module.css";

/** Tile cartogram of Australia: rows are rough latitude bands. */
const LAYOUT: (string | null)[][] = [[null, "NT", "QLD"], ["WA", "SA", "NSW"], [null, "ACT", "VIC"], [null, null, "TAS"]];

export function Breakdowns({ analytics: a }: { analytics: Analytics }) {
  const catMax = Math.max(1, ...a.byCategory.map((c) => c.value));
  const prodMax = Math.max(1, ...a.topProducts.map((c) => c.value));
  const stateMax = Math.max(1, ...a.byState.map((s) => s.value));
  const byState = new Map(a.byState.map((s) => [s.label, s]));
  return (
    <>
      <section className={`${styles.panel} ${styles.span4}`} aria-labelledby="cat-h">
        <h2 id="cat-h">Revenue by category</h2>
        <ul className={styles.bars} data-testid="by-category">
          {a.byCategory.map((c) => (
            <li key={c.label} className={styles.bar2}><div><span>{c.label}</span><span>{audWhole(c.value)}</span></div><div className={styles.track}><i style={{ width: `${(c.value / catMax) * 100}%` }} /></div></li>
          ))}
        </ul>
      </section>
      <section className={`${styles.panel} ${styles.span4}`} aria-labelledby="top-h">
        <h2 id="top-h">Top products</h2>
        <ol className={styles.bars} style={{ paddingLeft: 0, listStylePosition: "inside" }} data-testid="top-products">
          {a.topProducts.map((p) => (
            <li key={p.id} className={styles.bar2}><div><span>{p.label}</span><span>{audWhole(p.value)} · {p.units} units</span></div><div className={styles.track}><i style={{ width: `${(p.value / prodMax) * 100}%` }} /></div></li>
          ))}
        </ol>
      </section>
      <section className={`${styles.panel} ${styles.span4}`} aria-labelledby="state-h">
        <h2 id="state-h">Sales by state</h2>
        <div className={styles.tiles} role="list" data-testid="by-state">
          {LAYOUT.flat().map((code, i) => {
            if (!code) return <div key={`g${i}`} className={styles.tileGap} aria-hidden="true" />;
            const s = byState.get(code);
            const v = s?.value ?? 0;
            return <div key={code} role="listitem" className={styles.tile} style={{ ["--heat" as string]: v / stateMax }} aria-label={`${code}: ${audWhole(v)} from ${s?.orders ?? 0} orders`}><b>{code}</b><span>{audWhole(v)}</span></div>;
          })}
        </div>
      </section>
    </>
  );
}
