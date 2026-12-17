"use client";

import { Fragment, useState } from "react";
import { assignTable, closeTable, displayState, isLive, requestBill, seatReservation, seatWalkIn, setReservationStatus } from "../bookings";
import type { DisplayState } from "../bookings";
import { act, store, update } from "../store";
import type { Reservation, Table } from "../types";
import { slotLabel } from "../time";
import { Badge } from "../ui/bits";
import { aud, cx, longDayOf } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import a from "./admin.module.css";
import s from "../ui/shared.module.css";

const FILL: Record<DisplayState, string> = { free: "#2f2b26", seated: "#ff7a3d", bill: "#f0c14f", reserved: "#7d8f45" };
const TEXT: Record<DisplayState, string> = { free: "#efe6d2", seated: "#1a0f08", bill: "#1a0f08", reserved: "#10140a" };
const LABEL: Record<DisplayState, string> = { free: "Free", seated: "Seated", bill: "Needs bill", reserved: "Reserved" };

function Shape({ t, st, selected }: { t: Table; st: DisplayState; selected: boolean }) {
  const stroke = selected ? "#ffb27a" : "#6b6355";
  const sw = selected ? 4 : 2;
  if (t.shape === "round") return <circle cx={t.x} cy={t.y} r="34" fill={FILL[st]} stroke={stroke} strokeWidth={sw} />;
  const w = t.shape === "square" ? 72 : t.id === "t12" ? 60 : t.seats >= 8 ? 130 : 110;
  const h = t.id === "t12" ? 130 : t.shape === "square" ? 72 : 62;
  return <rect x={t.x - w / 2} y={t.y - h / 2} width={w} height={h} rx="12" fill={FILL[st]} stroke={stroke} strokeWidth={sw} />;
}

function Panel({ table, onDone }: { table: Table; onDone: () => void }) {
  const state = store.use();
  const now = useNow();
  const [party, setParty] = useState("2");
  const [amount, setAmount] = useState("");
  const [msg, setMsg] = useState("");
  const st = displayState(state, table, now);
  const upcoming = state.reservations.filter((r) => r.tableId === table.id && r.status === "booked").sort((x, y) => x.start - y.start);

  const run = (fn: Parameters<typeof act>[0]) => {
    const error = act(fn);
    setMsg(error);
    return !error;
  };

  return (
    <section className={a.panel} aria-label={`${table.name} actions`} data-testid={`table-panel-${table.id}`}>
      <h2>
        {table.name} &middot; seats {table.seats}
      </h2>
      <Badge tone={st === "free" ? "ok" : st === "bill" ? "warn" : "info"}>{LABEL[st]}</Badge>
      {table.state !== "free" && (
        <p style={{ margin: 0 }}>
          Party of {table.party}, seated {table.seatedAt ? slotLabel(table.seatedAt) : ""}.
        </p>
      )}
      {upcoming.map((r) => (
        <p key={r.id} className={a.statSub}>
          Booked: {r.name}, {r.party} at {slotLabel(r.start)} ({r.ref})
        </p>
      ))}
      {table.state === "free" && (
        <div className={a.actions}>
          <div className={s.field} style={{ width: "6rem" }}>
            <label className={s.label} htmlFor={`party-${table.id}`}>
              Guests
            </label>
            <input id={`party-${table.id}`} className={s.input} inputMode="numeric" value={party} onChange={(e) => setParty(e.target.value)} />
          </div>
          <button type="button" className={cx(s.btn, s.ember)} onClick={() => run((x, at) => seatWalkIn(x, table.id, Number(party), at))} data-testid={`seat-walkin-${table.id}`}>
            Seat walk-in
          </button>
        </div>
      )}
      {table.state === "seated" && (
        <button type="button" className={s.btn} onClick={() => update((x) => requestBill(x, table.id))} data-testid={`bill-${table.id}`}>
          Request bill
        </button>
      )}
      {table.state !== "free" && (
        <div className={a.actions}>
          <div className={s.field} style={{ width: "9rem" }}>
            <label className={s.label} htmlFor={`amt-${table.id}`}>
              Bill amount (AUD)
            </label>
            <input id={`amt-${table.id}`} className={s.input} inputMode="decimal" value={amount} placeholder="0.00" onChange={(e) => setAmount(e.target.value)} data-testid={`amount-${table.id}`} />
          </div>
          <button
            type="button"
            className={cx(s.btn, s.ember)}
            onClick={() => {
              const n = amount.trim() === "" ? 0 : Number(amount);
              if (run((x, at) => closeTable(x, table.id, at, n))) onDone();
            }}
            data-testid={`close-${table.id}`}
          >
            {Number(amount) > 0 ? `Take ${aud(Number(amount))} and clear` : "Clear table"}
          </button>
        </div>
      )}
      {msg && (
        <p className={a.msg} role="alert">
          {msg}
        </p>
      )}
    </section>
  );
}

function ResRow({ r, tables }: { r: Reservation; tables: Table[] }) {
  const [msg, setMsg] = useState("");
  const live = isLive(r);
  const run = (fn: Parameters<typeof act>[0]) => setMsg(act(fn));
  return (
    <li className={a.feedItem} style={{ flexWrap: "wrap" }} data-testid={`res-row-${r.id}`}>
      <span>
        <strong>{slotLabel(r.start)}</strong> &middot; {r.name} &middot; party of {r.party} &middot; <span className={a.mono}>{r.ref}</span>
        {r.notes ? <span className={a.statSub}> &middot; {r.notes}</span> : null}
      </span>
      <span className={a.actions}>
        <Badge tone={r.status === "booked" ? "info" : r.status === "seated" ? "ok" : "bad"}>{r.status}</Badge>
        {r.status === "booked" && (
          <>
            <label className={s.sr} htmlFor={`as-${r.id}`}>
              Table for {r.name}
            </label>
            <select id={`as-${r.id}`} className={s.input} style={{ width: "7rem" }} value={r.tableId ?? ""} onChange={(e) => run((x, at) => assignTable(x, r.id, e.target.value, at))}>
              <option value="" disabled>
                Table
              </option>
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.seats})
                </option>
              ))}
            </select>
            <button type="button" className={cx(s.btn, s.small)} onClick={() => run((x, at) => seatReservation(x, r.id, at))} data-testid={`checkin-${r.id}`}>
              Check in
            </button>
            <button type="button" className={cx(s.btn, s.small, s.ghost)} onClick={() => update((x) => setReservationStatus(x, r.id, "no-show"))}>
              No-show
            </button>
          </>
        )}
        {live && (
          <button type="button" className={cx(s.btn, s.small, s.danger)} onClick={() => update((x) => setReservationStatus(x, r.id, "cancelled"))} data-testid={`res-cancel-${r.id}`}>
            Cancel
          </button>
        )}
      </span>
      {msg && (
        <p className={a.msg} role="alert" style={{ width: "100%" }}>
          {msg}
        </p>
      )}
    </li>
  );
}

export function Tables() {
  const state = store.use();
  const now = useNow();
  const [sel, setSel] = useState<string | null>(null);
  const selected = state.tables.find((t) => t.id === sel);
  const list = [...state.reservations].sort((x, y) => x.start - y.start);

  return (
    <>
      <div className={a.head}>
        <div>
          <h1 className={a.h1}>
            Floor <em>plan</em>
          </h1>
          <p className={a.sub}>Select a table to seat a walk-in, request the bill or clear it. Bookings from the website appear in the list below.</p>
        </div>
      </div>
      <div className={cx(a.grid, a.g21)}>
        <section className={a.panel} aria-label="Floor plan">
          <svg viewBox="0 0 640 400" className={a.plan} role="group" aria-label="Restaurant floor plan with 12 tables">
            {state.tables.map((t) => {
              const st = displayState(state, t, now);
              return (
                <g
                  key={t.id}
                  className={a.tbl}
                  role="button"
                  tabIndex={0}
                  aria-label={`${t.name}, seats ${t.seats}, ${LABEL[st]}${t.state !== "free" ? `, party of ${t.party}` : ""}`}
                  aria-pressed={sel === t.id}
                  onClick={() => setSel(t.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSel(t.id);
                    }
                  }}
                  data-testid={`table-${t.id}`}
                >
                  <Shape t={t} st={st} selected={sel === t.id} />
                  <text x={t.x} y={t.y - 2} textAnchor="middle" fontSize="15" fontWeight="700" fill={TEXT[st]}>
                    {t.name}
                  </text>
                  <text x={t.x} y={t.y + 15} textAnchor="middle" fontSize="12" fill={TEXT[st]}>
                    {t.state !== "free" ? `${t.party}/${t.seats}` : LABEL[st]}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className={a.legend}>
            {(Object.keys(LABEL) as DisplayState[]).map((k) => (
              <span key={k}>
                <span className={a.sw} style={{ background: FILL[k], border: "1px solid #6b6355" }} />
                {LABEL[k]}
              </span>
            ))}
          </div>
        </section>
        {selected ? <Panel key={selected.id} table={selected} onDone={() => setSel(null)} /> : <div className={a.empty}>Choose a table on the plan.</div>}
      </div>

      <section className={a.panel} aria-label="Reservations">
        <h2>Reservations</h2>
        {list.length === 0 ? (
          <p className={a.statSub} data-testid="res-empty">
            No bookings yet.
          </p>
        ) : (
          <ul className={a.list}>
            {list.map((r, i) => (
              <Fragment key={r.id}>
                {(i === 0 || longDayOf(list[i - 1].start) !== longDayOf(r.start)) && (
                  <li className={a.statSub} style={{ paddingTop: "0.5rem" }}>
                    {longDayOf(r.start)}
                  </li>
                )}
                <ResRow r={r} tables={state.tables.filter((t) => t.seats >= r.party)} />
              </Fragment>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
