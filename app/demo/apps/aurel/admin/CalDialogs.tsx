"use client";

import { useState } from "react";
import { MINUTE, dateTimeLabel, fromDateInput, fromTimeInput, startOfDay, timeLabel, toDateInput, toTimeInput } from "../dates";
import { cancelEvent, createEvent, rescheduleEvent } from "../crm";
import { store } from "../store";
import type { AurelState, CalEvent, EventKind } from "../types";
import { Dialog } from "../ui/Dialog";
import { SelectField, TextField } from "../ui/Form";
import ui from "../ui/ui.module.css";
import css from "./admin.module.css";

const ERRORS: Record<string, string> = {
  conflict: "That clashes with another booking for this agent. Pick a different time.",
  title: "Give the event a title.",
  time: "Enter a valid date and time.",
  missing: "That event no longer exists.",
};

export function EventDialog({ state, event, onClose, onFeature }: { state: AurelState; event: CalEvent; onClose: () => void; onFeature: (id: string) => void }) {
  const agent = state.agents.find((a) => a.id === event.agentId);
  const listing = state.listings.find((l) => l.id === event.listingId);
  const [date, setDate] = useState(toDateInput(event.start));
  const [time, setTime] = useState(toTimeInput(event.start));
  const [error, setError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const cancelled = event.status === "cancelled";

  function reschedule(e: React.FormEvent) {
    e.preventDefault();
    const day = fromDateInput(date);
    const start = day === null ? null : fromTimeInput(day, time);
    if (start === null) return setError(ERRORS.time);
    const r = rescheduleEvent(store.get(), event.id, start);
    if (!r.ok) return setError(ERRORS[r.error] ?? "Could not reschedule.");
    store.set(() => r.state);
    onFeature("calendar-reschedule");
    onClose();
  }

  return (
    <Dialog title={event.title} onClose={onClose} testId="event-dialog">
      <dl className={css.defs}>
        <div><dt>When</dt><dd>{dateTimeLabel(event.start)} to {timeLabel(event.end)}</dd></div>
        <div><dt>Agent</dt><dd>{agent?.name}</dd></div>
        <div><dt>Contact</dt><dd>{event.contact || "None"}</dd></div>
        <div><dt>Property</dt><dd>{listing ? `${listing.address}, ${listing.suburb}` : "None"}</dd></div>
        <div><dt>Reference</dt><dd>{event.ref}</dd></div>
        <div><dt>Status</dt><dd>{cancelled ? "Cancelled" : "Scheduled"}</dd></div>
      </dl>
      {cancelled ? null : (
        <form className={css.stack} onSubmit={reschedule} noValidate>
          <div className={ui.row}>
            <TextField label="New date" type="date" value={date} onChange={setDate} testId="resched-date" />
            <TextField label="New time" type="time" value={time} onChange={setTime} testId="resched-time" />
          </div>
          {error ? <p className={`${ui.banner} ${ui.bannerError}`} role="alert" data-testid="event-error">{error}</p> : null}
          <div className={css.drawerActions}>
            <button type="submit" className={css.btn} data-testid="resched-submit">Reschedule</button>
            {confirmCancel ? (
              <button type="button" className={css.btnDanger} onClick={() => { store.set((s) => cancelEvent(s, event.id)); onFeature("calendar-cancel"); onClose(); }} data-testid="cancel-confirm">Confirm cancel</button>
            ) : (
              <button type="button" className={css.btnDanger} onClick={() => setConfirmCancel(true)} data-testid="cancel-event">Cancel event</button>
            )}
          </div>
        </form>
      )}
    </Dialog>
  );
}

export function NewEventDialog({ state, day, onClose, onFeature }: { state: AurelState; day: number; onClose: () => void; onFeature: (id: string) => void }) {
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<EventKind>("meeting");
  const [agentId, setAgentId] = useState(state.agents[0]?.id ?? "");
  const [date, setDate] = useState(toDateInput(day));
  const [time, setTime] = useState("10:00");
  const [minutes, setMinutes] = useState("45");
  const [contact, setContact] = useState("");
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const d = fromDateInput(date);
    const start = d === null ? null : fromTimeInput(startOfDay(d), time);
    if (start === null) return setError(ERRORS.time);
    const r = createEvent(store.get(), { kind, title, listingId: null, agentId, start, minutes: Number(minutes), contact });
    if (!r.ok) return setError(ERRORS[r.error] ?? "Could not create the event.");
    store.set(() => r.state);
    onFeature("calendar-create");
    onClose();
  }

  return (
    <Dialog title="New calendar event" onClose={onClose} testId="new-event-dialog">
      <form className={css.stack} onSubmit={submit} noValidate>
        <TextField label="Title" value={title} onChange={setTitle} testId="event-title" />
        <div className={ui.row}>
          <SelectField label="Type" value={kind} onChange={(v) => setKind(v as EventKind)} options={[{ value: "meeting", label: "Meeting" }, { value: "appraisal", label: "Appraisal" }, { value: "inspection", label: "Inspection" }, { value: "private", label: "Private inspection" }, { value: "auction", label: "Auction" }]} />
          <SelectField label="Agent" value={agentId} onChange={setAgentId} options={state.agents.map((a) => ({ value: a.id, label: a.name }))} testId="event-agent" />
        </div>
        <div className={ui.row}>
          <TextField label="Date" type="date" value={date} onChange={setDate} testId="event-date" />
          <TextField label="Start time" type="time" value={time} onChange={setTime} testId="event-time" />
        </div>
        <div className={ui.row}>
          <SelectField label="Length" value={minutes} onChange={setMinutes} options={[15, 30, 45, 60, 90].map((m) => ({ value: String(m), label: `${m} minutes` }))} />
          <TextField label="Contact (optional)" value={contact} onChange={setContact} />
        </div>
        {error ? <p className={`${ui.banner} ${ui.bannerError}`} role="alert" data-testid="event-error">{error}</p> : null}
        <p className={ui.hint}>Ends at {(() => { const d = fromDateInput(date); const s = d === null ? null : fromTimeInput(startOfDay(d), time); return s === null ? "..." : timeLabel(s + Number(minutes) * MINUTE); })()}.</p>
        <button type="submit" className={ui.btn} data-testid="event-submit">Create event</button>
      </form>
    </Dialog>
  );
}
