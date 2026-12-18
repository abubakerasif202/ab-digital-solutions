"use client";

import { Amount } from "../../../_shared/Amount";

import { customerStatusLabel, stockLevel, todayStats, STATUS_LABEL } from "../orders";
import { patchUi, store } from "../store";
import { useApp } from "../ctx";
import { Ago, Badge } from "../ui/bits";
import { aud, audWhole, cx } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import type { OrderStatus } from "../types";
import a from "./admin.module.css";
import s from "../ui/shared.module.css";

const SHOWN: OrderStatus[] = ["received", "preparing", "ready", "completed"];

function Spark({ values, from }: { values: number[]; from: number }) {
  const max = Math.max(1, ...values);
  const hours = values.map((v, i) => ({ v, h: from + i }));
  return (
    <svg viewBox={`0 0 ${hours.length * 24} 90`} className={a.chart} role="img" aria-label={`Orders per hour, busiest hour has ${max} orders`}>
      {hours.map(({ v, h }, i) => (
        <g key={h}>
          <rect x={i * 24 + 3} y={70 - (v / max) * 62} width="18" height={Math.max(2, (v / max) * 62)} rx="3" fill={v === max ? "#ff7a3d" : "#a9bc6a"} />
          <text x={i * 24 + 12} y="86" textAnchor="middle" fontSize="11" fill="#b3aa96">
            {h % 12 === 0 ? 12 : h % 12}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function Tonight() {
  const state = store.use();
  const { onViewChange } = useApp();
  const now = useNow();
  const t = todayStats(state, now);
  const pct = Math.min(1, t.revenue / t.target);
  const low = state.ingredients.filter((i) => ["low", "critical", "out"].includes(stockLevel(i)));
  const feed = [...state.orders].sort((x, y) => y.updatedAt - x.updatedAt).slice(0, 8);
  const range = t.hourly.slice(12, 24);

  return (
    <>
      <div className={a.head}>
        <div>
          <h1 className={a.h1}>
            Tonight at the <em>pass</em>
          </h1>
          <p className={a.sub}>Live figures from every order, booking and table in this demo.</p>
        </div>
        <button type="button" className={cx(s.btn, s.ghost)} onClick={() => onViewChange("customer")} data-testid="admin-customer-link">
          Customer view
        </button>
      </div>

      <div className={cx(a.grid, a.g4)}>
        <section className={a.panel} aria-label="Revenue">
          <h2>Revenue vs target</h2>
          <div className={a.stat} data-testid="stat-revenue">
            <Amount value={t.revenue} />
          </div>
          <div className={a.meter} role="progressbar" aria-valuemin={0} aria-valuemax={t.target} aria-valuenow={Math.round(t.revenue)} aria-label="Revenue against target">
            <div className={a.meterFill} style={{ transform: `scaleX(${pct})` }} />
          </div>
          <p className={a.statSub}>
            Target {audWhole(t.target)} &middot; {aud(t.inProgressValue)} still in the kitchen
          </p>
        </section>
        <section className={a.panel} aria-label="Orders">
          <h2>Orders today</h2>
          <div className={a.stat} data-testid="stat-orders">
            {t.orders.length}
          </div>
          <p className={a.statSub}>{t.completed} completed &middot; {t.byStatus.cancelled + t.byStatus.rejected} cancelled</p>
        </section>
        <section className={a.panel} aria-label="Covers">
          <h2>Covers</h2>
          <div className={a.stat}>{t.covers}</div>
          <p className={a.statSub}>Guests seated and fed tonight</p>
        </section>
        <section className={a.panel} aria-label="Average ticket">
          <h2>Average ticket</h2>
          <div className={a.stat}><Amount value={t.avgTicket} /></div>
          <p className={a.statSub}>Across completed orders</p>
        </section>
      </div>

      <div className={cx(a.grid, a.g21)}>
        <section className={a.panel} aria-label="Order pipeline">
          <h2>In the kitchen</h2>
          <div className={cx(a.grid, a.g4)}>
            {SHOWN.map((st) => (
              <div key={st}>
                <div className={a.stat} data-testid={`count-${st}`}>
                  {t.byStatus[st]}
                </div>
                <p className={a.statSub}>{STATUS_LABEL[st]}</p>
              </div>
            ))}
          </div>
          <h2>Busy hours (12pm to midnight)</h2>
          <Spark values={range} from={12} />
        </section>
        <section className={a.panel} aria-label="Stock alerts">
          <h2>Stock alerts</h2>
          {low.length === 0 ? (
            <p className={a.statSub}>Everything is above par.</p>
          ) : (
            <ul className={a.list}>
              {low.map((i) => (
                <li key={i.id} className={a.feedItem}>
                  <span>{i.name}</span>
                  <Badge tone={stockLevel(i) === "low" ? "warn" : "bad"}>
                    {i.stock} {i.unit}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className={cx(s.btn, s.small, s.ghost)} onClick={() => patchUi({ adminTab: "inventory" })}>
            Open stock
          </button>
        </section>
      </div>

      <section className={a.panel} aria-label="Live feed">
        <h2>Live feed</h2>
        <ul className={a.list} aria-live="polite">
          {feed.map((o) => (
            <li key={o.id} className={a.feedItem}>
              <span>
                <strong className={a.mono}>{o.number}</strong> &middot; {o.channel} &middot; {customerStatusLabel(o)}
              </span>
              <span>
                {aud(o.total)} &middot; <Ago ts={o.updatedAt} />
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
