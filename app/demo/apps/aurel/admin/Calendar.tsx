"use client";

import { useState } from "react";
import { useMediaQuery } from "../../../_shared/hooks";
import { HOUR, addDays, dayLabel, longDayLabel, startOfDay, startOfWeek, timeLabel } from "../dates";
import { layoutDay } from "../crm";
import type { AurelState, CalEvent } from "../types";
import css from "./admin.module.css";
import { EventDialog, NewEventDialog } from "./CalDialogs";

const FIRST = 8;
const LAST = 19;
const ROW = 56;

/** Ref callback: bring the booked event into view and focus it when the CRM opens from a confirmation. */
function landOn(el: HTMLButtonElement | null) {
  if (!el) return;
  el.scrollIntoView?.({ block: "nearest" });
  el.focus({ preventScroll: true });
}

interface Props {
  state: AurelState;
  now: number;
  /** Day to land on (start of day) and an event to highlight, set by the booking confirmation link. */
  landDay: number | null;
  highlightEvent: string | null;
  onFeature: (id: string) => void;
}

export function CalendarTab({ state, now, landDay, highlightEvent, onFeature }: Props) {
  const narrow = useMediaQuery("(max-width: 860px)");
  const [anchor, setAnchor] = useState(startOfDay(landDay ?? now));
  const [agent, setAgent] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const weekStart = startOfWeek(anchor);
  const days = narrow ? [anchor] : Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const events = state.events.filter((e) => e.status === "scheduled" && (agent === "all" || e.agentId === agent));
  const open = state.events.find((e) => e.id === openId);
  const colour = (e: CalEvent) => state.agents.find((a) => a.id === e.agentId)?.colour ?? "#555";
  const step = narrow ? 1 : 7;

  const label = narrow ? longDayLabel(anchor) : `${dayLabel(weekStart)} to ${dayLabel(addDays(weekStart, 6))}`;

  return (
    <section className={css.pane} aria-labelledby="cal-title">
      <div className={css.toolbar}>
        <h2 id="cal-title" className={css.paneTitle}>
          Calendar
        </h2>
        <div className={css.calNav}>
          <button type="button" className={css.btnSmall} onClick={() => setAnchor(addDays(anchor, -step))} aria-label={narrow ? "Previous day" : "Previous week"} data-testid="cal-prev">
            &larr;
          </button>
          <button type="button" className={css.btnSmall} onClick={() => setAnchor(startOfDay(now))} data-testid="cal-today">
            Today
          </button>
          <button type="button" className={css.btnSmall} onClick={() => setAnchor(addDays(anchor, step))} aria-label={narrow ? "Next day" : "Next week"} data-testid="cal-next">
            &rarr;
          </button>
          <strong className={css.calLabel} role="status" aria-live="polite" data-testid="cal-label">
            {label}
          </strong>
        </div>
        <label className={css.inline}>
          <span>Agent</span>
          <select value={agent} onChange={(e) => setAgent(e.target.value)} data-testid="cal-agent">
            <option value="all">All agents</option>
            {state.agents.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </label>
        <button type="button" className={css.btn} onClick={() => setCreating(true)} data-testid="cal-new">
          New event
        </button>
      </div>
      <ul className={css.legendRow} aria-label="Agent colours">
        {state.agents.map((a) => (
          <li key={a.id}><span className={css.agentDot} style={{ background: a.colour }} aria-hidden="true" /> {a.name}</li>
        ))}
      </ul>

      {narrow ? (
        <ul className={css.cardList} data-testid="cal-day-list">
          {events.filter((e) => startOfDay(e.start) === anchor).sort((a, b) => a.start - b.start).map((e) => (
            <li key={e.id}>
              <button type="button" ref={highlightEvent === e.id ? landOn : undefined} className={`${css.rowCard} ${highlightEvent === e.id ? css.eventHit : ""}`} style={{ borderLeft: `5px solid ${colour(e)}` }} onClick={() => setOpenId(e.id)} data-testid={`crm-inspection-${e.id}`}>
                <strong>{timeLabel(e.start)} to {timeLabel(e.end)}</strong>
                <span>{e.title}</span>
                <span>{e.contact} &middot; {state.agents.find((a) => a.id === e.agentId)?.name}</span>
              </button>
            </li>
          ))}
          {events.every((e) => startOfDay(e.start) !== anchor) ? <li className={css.colEmpty}>Nothing scheduled this day.</li> : null}
        </ul>
      ) : (
        <div className={css.weekWrap}>
          <div className={css.week} style={{ ["--rows" as string]: LAST - FIRST }} data-testid="cal-week">
            <div className={css.timeCol} aria-hidden="true">
              <div className={css.dayHead} />
              {Array.from({ length: LAST - FIRST }, (_, i) => (
                <div key={i} className={css.hourLabel} style={{ height: ROW }}>{`${FIRST + i}:00`}</div>
              ))}
            </div>
            {days.map((d) => {
              const todays = layoutDay(events.filter((e) => startOfDay(e.start) === d));
              return (
                <div key={d} className={css.dayCol}>
                  <div className={`${css.dayHead} ${d === startOfDay(now) ? css.dayToday : ""}`}>{dayLabel(d)}</div>
                  <div className={css.dayBody} style={{ height: (LAST - FIRST) * ROW }}>
                    {Array.from({ length: LAST - FIRST }, (_, i) => (
                      <div key={i} className={css.hourLine} style={{ top: i * ROW }} />
                    ))}
                    {todays.map(({ event: e, lane, lanes }) => {
                      const top = Math.max(0, ((e.start - d) / HOUR - FIRST) * ROW);
                      const height = Math.max(24, ((e.end - e.start) / HOUR) * ROW - 2);
                      return (
                        <button
                          key={e.id}
                          type="button"
                          className={`${css.event} ${highlightEvent === e.id ? css.eventHit : ""}`}
                          style={{ top, height, left: `${(lane / lanes) * 100}%`, width: `${100 / lanes}%`, background: colour(e) }}
                          ref={highlightEvent === e.id ? landOn : undefined}
                          onClick={() => setOpenId(e.id)}
                          title={e.title}
                          data-testid={`crm-inspection-${e.id}`}
                        >
                          <strong>{timeLabel(e.start)}</strong> {e.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {open ? <EventDialog state={state} event={open} onClose={() => setOpenId(null)} onFeature={onFeature} /> : null}
      {creating ? <NewEventDialog state={state} day={anchor} onClose={() => setCreating(false)} onFeature={onFeature} /> : null}
      <p className={css.hint}>Click an event to reschedule or cancel it. Clashes for the same agent are blocked.</p>
    </section>
  );
}
