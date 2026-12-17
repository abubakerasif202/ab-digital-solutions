"use client";

import { useState } from "react";
import { audWhole } from "../../../_shared/format";
import { addDays, dateTimeLabel, fromDateInput, relative, startOfDay, toDateInput } from "../dates";
import { addNote, addTask, convertLeadToDeal, markLost, reopenLead, stageLabel, toggleTask } from "../crm";
import { store } from "../store";
import type { AurelState, Lead } from "../types";
import { Dialog } from "../ui/Dialog";
import ui from "../ui/ui.module.css";
import css from "./admin.module.css";

interface Props {
  state: AurelState;
  lead: Lead;
  now: number;
  onClose: () => void;
  onFeature: (id: string) => void;
}

const REASONS = ["Bought elsewhere", "Budget too low", "No response", "Not ready to buy"];

export function LeadDrawer({ state, lead, now, onClose, onFeature }: Props) {
  const [note, setNote] = useState("");
  const [task, setTask] = useState("");
  const [due, setDue] = useState(toDateInput(addDays(startOfDay(now), 2)));
  const [reason, setReason] = useState(REASONS[0]);
  const deal = state.deals.find((d) => d.leadId === lead.id && !d.lost);
  const listing = state.listings.find((l) => l.id === lead.listingId);
  const agent = state.agents.find((a) => a.id === lead.agentId);
  const update = (fn: (s: AurelState) => AurelState) => store.set(fn);

  return (
    <Dialog title={lead.name} variant="side" onClose={onClose} testId="lead-drawer">
      <div className={css.drawer}>
        <p className={css.dealMeta}>
          <span className={`${css.pill} ${css[`pill_${lead.status}`]}`}>{lead.status}</span> {lead.source} &middot; {agent?.name}
        </p>
        <dl className={css.defs}>
          <div><dt>Email</dt><dd>{lead.email}</dd></div>
          <div><dt>Phone</dt><dd>{lead.phone}</dd></div>
          <div><dt>Interest</dt><dd>{lead.interest}</dd></div>
          <div><dt>Budget</dt><dd>{audWhole(lead.budget)}</dd></div>
          <div><dt>Property</dt><dd>{listing ? `${listing.address}, ${listing.suburb}` : "None linked"}</dd></div>
          <div><dt>Deal stage</dt><dd>{deal ? stageLabel(deal.stage) : lead.status === "lost" ? `Lost: ${lead.lostReason}` : "No open deal"}</dd></div>
        </dl>

        <div className={css.drawerActions}>
          {lead.status === "lost" ? (
            <button type="button" className={css.btn} onClick={() => update((s) => reopenLead(s, lead.id, Date.now()))} data-testid="lead-reopen">Reopen lead</button>
          ) : (
            <>
              {!deal ? <button type="button" className={css.btn} onClick={() => { update((s) => convertLeadToDeal(s, lead.id, Date.now())); onFeature("lead-convert"); }} data-testid="lead-convert">Convert to deal</button> : null}
              <label className={css.inline}>
                <span>Lost reason</span>
                <select value={reason} onChange={(e) => setReason(e.target.value)}>
                  {REASONS.map((r) => <option key={r}>{r}</option>)}
                </select>
              </label>
              <button type="button" className={css.btnDanger} onClick={() => update((s) => markLost(s, lead.id, reason, Date.now()))} data-testid="lead-lost">Mark lost</button>
            </>
          )}
        </div>

        <section aria-labelledby="notes-h">
          <h3 id="notes-h" className={css.subTitle}>Notes</h3>
          <form className={css.stack} onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; update((s) => addNote(s, lead.id, note, Date.now())); setNote(""); }}>
            <label className={css.inline}><span>Add a note</span><textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} data-testid="lead-note-input" /></label>
            <button type="submit" className={css.btn} disabled={!note.trim()} data-testid="lead-note-add">Save note</button>
          </form>
          <ul className={css.plain}>
            {lead.notes.map((n) => <li key={n.id}><strong>{n.author}</strong> <span className={css.muted}>{relative(n.at, now)}</span><br />{n.text}</li>)}
            {lead.notes.length === 0 ? <li className={css.muted}>No notes yet.</li> : null}
          </ul>
        </section>

        <section aria-labelledby="tasks-h">
          <h3 id="tasks-h" className={css.subTitle}>Tasks</h3>
          <form className={css.stack} onSubmit={(e) => { e.preventDefault(); const d = fromDateInput(due); if (!task.trim() || d === null) return; update((s) => addTask(s, lead.id, task, d)); setTask(""); }}>
            <label className={css.inline}><span>Task</span><input value={task} onChange={(e) => setTask(e.target.value)} data-testid="lead-task-input" /></label>
            <label className={css.inline}><span>Due</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
            <button type="submit" className={css.btn} disabled={!task.trim()} data-testid="lead-task-add">Add task</button>
          </form>
          <ul className={css.plain}>
            {lead.tasks.map((t) => (
              <li key={t.id}>
                <label className={css.check}>
                  <input type="checkbox" checked={t.done} onChange={() => update((s) => toggleTask(s, lead.id, t.id))} />
                  <span className={t.done ? css.done : undefined}>{t.text} <span className={css.muted}>due {dateTimeLabel(t.due).split(",").slice(0, 2).join(",")}</span></span>
                </label>
              </li>
            ))}
            {lead.tasks.length === 0 ? <li className={css.muted}>No tasks.</li> : null}
          </ul>
        </section>

        <section aria-labelledby="tl-h">
          <h3 id="tl-h" className={css.subTitle}>Timeline</h3>
          <ol className={css.timeline}>
            {lead.timeline.map((t, i) => <li key={`${t.at}-${i}`}><span className={css.muted}>{relative(t.at, now)}</span> {t.text}</li>)}
          </ol>
        </section>
        <button type="button" className={ui.btnGhost} onClick={onClose}>Close</button>
      </div>
    </Dialog>
  );
}
