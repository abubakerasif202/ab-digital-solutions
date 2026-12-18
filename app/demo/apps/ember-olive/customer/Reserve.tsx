"use client";

import { useState } from "react";
import { bookReservation, MAX_PARTY, slotsForDay } from "../bookings";
import type { Slot } from "../bookings";
import type { Errors } from "../pricing";
import type { Reservation } from "../types";
import { hoursOn, slotLabel, sydneyParts, sydneyTs } from "../time";
import { useApp } from "../ctx";
import { commit, patchUi, store } from "../store";
import { EMBER_SCENES } from "../media";
import { Field, Spinner } from "../ui/bits";
import { cx, longDayOf } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import s from "../ui/shared.module.css";
import f from "./flow.module.css";
import m from "./menu.module.css";

function DayStrip({ day, onPick }: { day: number; onPick: (d: number) => void }) {
  const now = useNow();
  if (!now) return null;
  const p = sydneyParts(now);
  return (
    <div className={f.days} role="group" aria-label="Choose a day">
      {Array.from({ length: 14 }, (_, i) => {
        const ts = sydneyTs(p.y, p.m, p.d + i, 12, 0);
        const closed = !hoursOn(ts);
        const label = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", weekday: "short" }).format(ts);
        const num = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", day: "numeric", month: "short" }).format(ts);
        return (
          <button key={i} type="button" className={cx(f.dayBtn, day === i && f.dayOn)} disabled={closed} aria-pressed={day === i} onClick={() => onPick(i)} data-testid={`res-day-${i}`} aria-label={`${label} ${num}${closed ? ", closed" : ""}`}>
            <span>{label}</span>
            <strong>{num.split(" ")[0]}</strong>
            <span>{closed ? "Closed" : num.split(" ")[1]}</span>
          </button>
        );
      })}
    </div>
  );
}

function SlotGrid({ day, party, value, onPick }: { day: number; party: number; value: number | null; onPick: (start: number) => void }) {
  const now = useNow();
  const state = store.use();
  const slots: Slot[] = now ? slotsForDay(state, day, party, Math.floor(now / 60000) * 60000) : [];
  if (slots.length === 0) {
    return (
      <p className={m.warnBox} role="status">
        {day === 0 ? "No more seatings today. Try another day." : "We're closed that day. Pick another."}
      </p>
    );
  }
  return (
    <div className={f.slots} role="group" aria-label="Available times">
      {slots.map((sl) => (
        <button key={sl.start} type="button" className={cx(f.slot, value === sl.start && f.slotOn)} disabled={!sl.available} aria-pressed={value === sl.start} onClick={() => onPick(sl.start)} data-testid={`res-slot-${sl.start}`}>
          {slotLabel(sl.start)}
        </button>
      ))}
    </div>
  );
}

export function Reserve() {
  const { track, onViewChange } = useApp();
  const [day, setDay] = useState(0);
  const [party, setParty] = useState(2);
  const [start, setStart] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Reservation | null>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const input = { name, phone, email, party, start: start ?? 0, notes };
    const probe = bookReservation(store.get(), input, Date.now());
    if (probe.errors) {
      setErrors(probe.errors);
      return;
    }
    setErrors({});
    setBusy(true);
    track("feature", "reservations");
    window.setTimeout(() => {
      const r = commit((st, at) => bookReservation(st, input, at), (x) => Boolean(x.reservation));
      setBusy(false);
      if (r.reservation) {
        setDone(r.reservation);
        track("complete", "reservation-booked");
      } else {
        setErrors(r.errors ?? {});
        setStart(null);
      }
    }, 400 + Math.random() * 400);
  }

  if (done) {
    return (
      <section className={f.page} aria-labelledby="rs-h">
        <div className={cx(f.card, f.done)} data-testid="res-confirmed">
          <div className={f.tick} aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </div>
          <h1 id="rs-h" className={f.title} tabIndex={-1} data-autofocus>
            You&apos;re <em>booked</em>
          </h1>
          <p className={f.orderNo} data-testid="res-ref">
            {done.ref}
          </p>
          <p className={f.sub}>
            Table for {done.party} on {longDayOf(done.start)} at {slotLabel(done.start)}. We will hold it for 15 minutes. A confirmation is on its way to {done.email} (demo only: nothing is actually sent).
          </p>
          <div className={f.row} style={{ justifyContent: "center" }}>
            <button
              type="button"
              className={cx(s.btn, s.ember)}
              onClick={() => {
                patchUi({ adminTab: "tables" });
                onViewChange("admin");
              }}
              data-testid="res-open-admin"
            >
              Open in admin
            </button>
            <button type="button" className={cx(s.btn, s.ghost)} onClick={() => { setDone(null); setStart(null); }}>
              Book another
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={f.page} aria-labelledby="rs-h">
      <h1 id="rs-h" className={f.title}>
        Book a <em>table</em>
      </h1>
      <p className={f.sub}>Open Tuesday to Sunday. Seatings are 90 minutes. For parties over {MAX_PARTY}, call 02 5550 0123.</p>
      <figure className={f.resHero}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={EMBER_SCENES.reservation.src}
          srcSet={EMBER_SCENES.reservation.srcSet} sizes="(max-width: 860px) 100vw, 50vw"
          alt={EMBER_SCENES.reservation.alt}
          width={EMBER_SCENES.reservation.width}
          height={EMBER_SCENES.reservation.height}
          decoding="async"
          className={f.resHeroImg}
        />
        <figcaption className={f.resHeroCap}>41 Darley Lane, Newtown &middot; Intimate timber booths and hearth-side tables</figcaption>
      </figure>
      <form className={f.cols} onSubmit={submit} noValidate>
        <div className={f.card}>
          <h2>When</h2>
          <DayStrip day={day} onPick={(d) => { setDay(d); setStart(null); }} />
          <Field label="Party size">
            {(p) => (
              <select {...p} className={s.input} value={party} onChange={(e) => { setParty(Number(e.target.value)); setStart(null); }} data-testid="res-party">
                {Array.from({ length: MAX_PARTY }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1} {i === 0 ? "guest" : "guests"}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <SlotGrid day={day} party={party} value={start} onPick={setStart} />
          {errors.time && (
            <p className={s.err} role="alert">
              {errors.time}
            </p>
          )}
          {errors.party && (
            <p className={s.err} role="alert">
              {errors.party}
            </p>
          )}
        </div>
        <div className={f.card}>
          <h2>Your details</h2>
          <Field label="Full name" error={errors.name}>
            {(p) => <input {...p} className={s.input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" data-testid="res-name" />}
          </Field>
          <Field label="Mobile" error={errors.phone}>
            {(p) => <input {...p} className={s.input} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="02 5550 0123" data-testid="res-phone" />}
          </Field>
          <Field label="Email" error={errors.email}>
            {(p) => <input {...p} className={s.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" data-testid="res-email" />}
          </Field>
          <Field label="Anything we should know?" hint="Allergies, high chairs, a birthday.">
            {(p) => <textarea {...p} className={s.input} value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} />}
          </Field>
          <button type="submit" className={cx(s.btn, s.ember, s.block)} disabled={busy || start === null} data-testid="res-submit">
            {busy ? (
              <>
                <Spinner label="Booking" /> Booking&hellip;
              </>
            ) : start === null ? (
              "Choose a time"
            ) : (
              `Book ${slotLabel(start)}`
            )}
          </button>
          <p className={f.demoNote}>Demo only: no booking is really made and no email is sent.</p>
        </div>
      </form>
    </section>
  );
}
