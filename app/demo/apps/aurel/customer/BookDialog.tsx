"use client";

import { useState } from "react";
import { addDays, dateTimeLabel, fromDateInput, longDayLabel, startOfDay, timeLabel, toDateInput } from "../dates";
import { bookInspection, listedSlots, privateSlots, type BookingInput } from "../crm";
import { store } from "../store";
import type { AurelState, ContactErrors, Listing } from "../types";
import { Dialog } from "../ui/Dialog";
import { DemoNote, Spinner, TextField, delay } from "../ui/Form";
import ui from "../ui/ui.module.css";
import css from "./dialogs.module.css";

interface Props {
  listing: Listing;
  state: AurelState;
  /** Captured by the click handler that opened the dialog, so render stays pure. */
  now: number;
  onClose: () => void;
  onFeature: (id: string) => void;
  onComplete: () => void;
  onSeeCalendar: (eventId: string, start: number) => void;
}

interface Done {
  ref: string;
  eventId: string;
  start: number;
  agent: string;
}

export function BookDialog({ listing, state, now, onClose, onFeature, onComplete, onSeeCalendar }: Props) {
  const agent = state.agents.find((a) => a.id === listing.agentId);
  const [mode, setMode] = useState<"open" | "private">("open");
  const [picked, setPicked] = useState<number | null>(null);
  const [date, setDate] = useState(toDateInput(addDays(startOfDay(now), 1)));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<ContactErrors>({});
  const [banner, setBanner] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  const dayStart = fromDateInput(date);
  const slots = mode === "open" ? listedSlots(state, listing, now) : dayStart === null ? [] : privateSlots(state, listing, dayStart, now);

  function switchMode(next: "open" | "private") {
    setMode(next);
    setPicked(null);
    setBanner("");
    setErrors({});
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBanner("");
    const next: ContactErrors = {};
    if (picked === null) next.slot = "Choose a time first.";
    setErrors(next);
    if (picked === null) {
      setBanner("Choose an inspection time to continue.");
      return;
    }
    setBusy(true);
    await delay(450 + (name.length % 5) * 90);
    const input: BookingInput = { listingId: listing.id, start: picked, kind: mode, contact: { name, email, phone }, notes };
    // Re-read the live state: another visitor (or tab) may have taken the slot while the form was open.
    const result = bookInspection(store.get(), input, Date.now());
    setBusy(false);
    if (!result.ok) {
      if (result.error === "invalid") {
        setErrors(result.errors ?? {});
        setBanner("Please fix the highlighted details.");
      } else if (result.error === "slot-taken") {
        setPicked(null);
        setBanner("That time was just taken. Please choose another slot.");
      } else {
        setBanner(result.error === "past" ? "That time has already passed." : "This property is no longer open for inspection.");
      }
      return;
    }
    store.set(() => result.state);
    onFeature("inspection-booking");
    onComplete();
    setDone({ ref: result.ref, eventId: result.event.id, start: result.event.start, agent: agent?.name ?? "your agent" });
  }

  if (done) {
    return (
      <Dialog title="Inspection booked" onClose={onClose} testId="booking-confirmation">
        <div className={css.success} role="status">
          <p className={css.ref}>
            Reference <strong data-testid="booking-ref">{done.ref}</strong>
          </p>
          <p>
            {listing.address}, {listing.suburb}
            <br />
            <strong>{dateTimeLabel(done.start)}</strong> with {done.agent}
          </p>
          <p className={ui.hint}>A confirmation would be emailed to {email}. This is a demo, so nothing was sent.</p>
        </div>
        <div className={css.actions}>
          <button type="button" className={ui.btnBrass} onClick={() => onSeeCalendar(done.eventId, done.start)} data-testid="see-in-calendar">
            See it in the agent&apos;s calendar
          </button>
          <button type="button" className={ui.btnGhost} onClick={onClose} data-testid="back-to-site">
            Back to the public site
          </button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog title={`Book an inspection`} onClose={onClose} testId="book-dialog">
      <p className={css.lead}>
        {listing.address}, {listing.suburb} with {agent?.name}
      </p>
      <form onSubmit={submit} noValidate className={css.form} data-testid="book-form">
        <div className={css.tabs} role="group" aria-label="Inspection type">
          <button type="button" aria-pressed={mode === "open"} onClick={() => switchMode("open")} data-testid="book-mode-open">
            Listed times
          </button>
          <button type="button" aria-pressed={mode === "private"} onClick={() => switchMode("private")} data-testid="book-mode-private">
            Private inspection
          </button>
        </div>
        {mode === "private" ? <TextField label="Preferred date" type="date" value={date} onChange={(v) => { setDate(v); setPicked(null); }} min={toDateInput(startOfDay(now))} testId="book-date" /> : null}
        <fieldset className={css.slots}>
          <legend className={ui.label}>{mode === "open" ? "Listed inspection times (30 minutes)" : `Available on ${dayStart ? longDayLabel(dayStart) : "the chosen date"} (45 minutes)`}</legend>
          {slots.length === 0 ? <p className={ui.hint}>No times available. {mode === "open" ? "Try a private inspection." : "Choose another date."}</p> : null}
          <div className={css.slotGrid}>
            {slots.map((s) => (
              <button key={s.start} type="button" className={`${css.slot} ${picked === s.start ? css.slotOn : ""}`} disabled={!s.free} aria-pressed={picked === s.start} onClick={() => setPicked(s.start)} data-testid={`slot-${s.start}`}>
                {mode === "open" ? dateTimeLabel(s.start) : timeLabel(s.start)}
                {!s.free ? <span> Taken</span> : null}
              </button>
            ))}
          </div>
          {errors.slot ? <p className={ui.error} role="alert">{errors.slot}</p> : null}
        </fieldset>
        <TextField label="Full name" value={name} onChange={setName} error={errors.name} autoComplete="name" testId="book-name" />
        <div className={ui.row}>
          <TextField label="Email" type="email" value={email} onChange={setEmail} error={errors.email} autoComplete="email" testId="book-email" />
          <TextField label="Phone" type="tel" value={phone} onChange={setPhone} error={errors.phone} autoComplete="tel" placeholder="02 5550 0123" testId="book-phone" />
        </div>
        <TextField label="Notes for the agent (optional)" multiline value={notes} onChange={setNotes} testId="book-notes" />
        {banner ? <p className={`${ui.banner} ${ui.bannerError}`} role="alert" data-testid="book-error">{banner}</p> : null}
        <DemoNote />
        <button type="submit" className={ui.btn} disabled={busy} data-testid="book-inspection-submit">
          {busy ? <><Spinner /> Booking...</> : "Confirm inspection"}
        </button>
      </form>
    </Dialog>
  );
}
