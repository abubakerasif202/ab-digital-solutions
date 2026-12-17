"use client";

import { Fragment, useState } from "react";
import { ROLE_LABEL } from "../data";
import { addShift, copyLastWeek, removeShift, rosterStats, updateShift, weekKeyOf } from "../ops";
import type { ShiftInput } from "../ops";
import { act, store, update } from "../store";
import { useApp } from "../ctx";
import { clockLabel } from "../time";
import type { Shift } from "../types";
import { Modal } from "../ui/Modal";
import { Field } from "../ui/bits";
import { aud, cx } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import a from "./admin.module.css";
import s from "../ui/shared.module.css";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const toTime = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const fromTime = (v: string) => {
  const [h, m] = v.split(":").map(Number);
  return h * 60 + (m || 0);
};

interface FormProps {
  weekKey: string;
  shift: Shift | null;
  presetDay: number;
  presetStaff: string;
  onClose: () => void;
}

function ShiftForm({ weekKey, shift, presetDay, presetStaff, onClose }: FormProps) {
  const { track } = useApp();
  const state = store.use();
  const [staffId, setStaffId] = useState(shift?.staffId ?? presetStaff);
  const [day, setDay] = useState(shift?.day ?? presetDay);
  const [start, setStart] = useState(toTime(shift?.start ?? 16 * 60));
  const [end, setEnd] = useState(toTime(shift?.end ?? 22 * 60));
  const [error, setError] = useState("");

  function save(event: React.FormEvent) {
    event.preventDefault();
    const input: ShiftInput = { staffId, day, start: fromTime(start), end: fromTime(end) };
    const message = act((st) => (shift ? updateShift(st, weekKey, shift.id, input) : addShift(st, weekKey, input)));
    if (message) {
      setError(message);
      return;
    }
    track("feature", "staff-rosters");
    onClose();
  }

  return (
    <Modal title={shift ? "Edit shift" : "Add a shift"} onClose={onClose} testId="shift-form">
      <form onSubmit={save} noValidate style={{ display: "grid", gap: "1rem" }}>
        <Field label="Team member">
          {(p) => (
            <select {...p} className={s.input} value={staffId} onChange={(e) => setStaffId(e.target.value)} data-testid="shift-staff">
              {state.staff.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({ROLE_LABEL[m.role]})
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Day">
          {(p) => (
            <select {...p} className={s.input} value={day} onChange={(e) => setDay(Number(e.target.value))} data-testid="shift-day">
              {DAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          )}
        </Field>
        <div className={s.grid2}>
          <Field label="Start">{(p) => <input {...p} type="time" className={s.input} value={start} onChange={(e) => setStart(e.target.value)} data-testid="shift-start" />}</Field>
          <Field label="Finish">{(p) => <input {...p} type="time" className={s.input} value={end} onChange={(e) => setEnd(e.target.value)} data-testid="shift-end" />}</Field>
        </div>
        {error && (
          <p className={a.msg} role="alert">
            {error}
          </p>
        )}
        <div className={a.actions} style={{ justifyContent: "flex-end" }}>
          {shift && (
            <button
              type="button"
              className={cx(s.btn, s.danger)}
              onClick={() => {
                update((st) => removeShift(st, weekKey, shift.id));
                onClose();
              }}
              data-testid="shift-remove"
            >
              Remove
            </button>
          )}
          <button type="submit" className={cx(s.btn, s.ember)} data-testid="shift-save">
            {shift ? "Save" : "Add shift"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function Roster() {
  const state = store.use();
  const now = useNow();
  const [offset, setOffset] = useState(0);
  const [form, setForm] = useState<{ shift: Shift | null; day: number; staff: string } | null>(null);
  const [msg, setMsg] = useState("");
  const key = weekKeyOf(now, offset);
  const shifts = state.rosters[key] ?? [];
  const stats = rosterStats(shifts, state.staff);

  return (
    <>
      <div className={a.head}>
        <div>
          <h1 className={a.h1}>
            Staff <em>roster</em>
          </h1>
          <p className={a.sub}>Week starting {key}. Overtime counts after 38 hours at 1.5 times the rate.</p>
        </div>
        <div className={a.actions}>
          {[-1, 0, 1].map((o) => (
            <button key={o} type="button" className={cx(s.chip, offset === o && s.chipOn)} aria-pressed={offset === o} onClick={() => setOffset(o)} data-testid={`roster-week-${o}`}>
              {o === -1 ? "Last week" : o === 0 ? "This week" : "Next week"}
            </button>
          ))}
          <button
            type="button"
            className={cx(s.btn, s.small)}
            onClick={() => setMsg(act((st) => copyLastWeek(st, key, weekKeyOf(now, offset - 1))) || "Copied last week's shifts into this roster.")}
            data-testid="roster-copy"
          >
            Copy last week
          </button>
        </div>
      </div>
      {msg && (
        <p className={cx(a.msg, msg.startsWith("Copied") && a.good)} role="status">
          {msg}
        </p>
      )}

      <div className={cx(a.grid, a.g4)}>
        <section className={a.panel}>
          <h2>Hours</h2>
          <div className={a.stat} data-testid="roster-hours">
            {stats.totalHours.toFixed(1)}
          </div>
        </section>
        <section className={a.panel}>
          <h2>Wage cost</h2>
          <div className={a.stat} data-testid="roster-cost">
            {aud(stats.totalCost)}
          </div>
        </section>
        {(["kitchen", "floor"] as const).map((r) => (
          <section key={r} className={a.panel}>
            <h2>{ROLE_LABEL[r]}</h2>
            <div className={a.stat}>{stats.perRole[r].hours.toFixed(1)} h</div>
            <p className={a.statSub}>{aud(stats.perRole[r].cost)}</p>
          </section>
        ))}
      </div>

      {stats.warnings.length > 0 && (
        <section className={a.panel} aria-label="Roster warnings" data-testid="roster-warnings">
          <h2>Warnings</h2>
          <ul className={a.list}>
            {stats.warnings.map((w, i) => (
              <li key={i} className={cx(a.msg, w.kind === "clash" ? "" : a.warnMsg)}>
                {w.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={a.panel} aria-label="Weekly roster">
        <div className={a.scroll} tabIndex={0} role="region" aria-label="Roster grid, scrolls sideways on small screens">
          <div className={a.rost}>
            <div className={a.rHead}>Team</div>
            {DAYS.map((d) => (
              <div key={d} className={a.rHead}>
                {d}
              </div>
            ))}
            {state.staff.map((m) => (
              <Fragment key={m.id}>
                <div>
                  <strong>{m.name}</strong>
                  <span className={a.statSub}>
                    {ROLE_LABEL[m.role]} &middot; {(stats.perStaff[m.id]?.hours ?? 0).toFixed(1)} h
                  </span>
                </div>
                {DAYS.map((d, day) => {
                  const here = shifts.filter((x) => x.staffId === m.id && x.day === day);
                  return (
                    <div key={d}>
                      {here.map((sh) => (
                        <button key={sh.id} type="button" className={cx(a.shift, stats.clashIds.has(sh.id) && a.clash)} onClick={() => setForm({ shift: sh, day, staff: m.id })} aria-label={`${m.name}, ${d}, ${clockLabel(sh.start)} to ${clockLabel(sh.end)}${stats.clashIds.has(sh.id) ? ", clashes" : ""}. Edit`} data-testid={`shift-${sh.id}`}>
                          {clockLabel(sh.start)}
                          <br />
                          {clockLabel(sh.end)}
                        </button>
                      ))}
                      <button type="button" className={a.addShift} onClick={() => setForm({ shift: null, day, staff: m.id })} aria-label={`Add shift for ${m.name} on ${d}`} data-testid={`shift-add-${m.id}-${day}`}>
                        +
                      </button>
                    </div>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </section>
      {form && <ShiftForm key={form.shift?.id ?? `new-${form.staff}-${form.day}`} weekKey={key} shift={form.shift} presetDay={form.day} presetStaff={form.staff} onClose={() => setForm(null)} />}
    </>
  );
}
