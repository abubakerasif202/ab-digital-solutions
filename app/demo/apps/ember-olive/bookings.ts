import type { Order, Reservation, ReservationStatus, State, Table } from "./types";
import { validateContact } from "./pricing";
import type { Errors } from "./pricing";
import { MINUTE_MS, hoursOn, sydneyParts, sydneyTs } from "./time";

export const TURN_MIN = 90;
export const MAX_PARTY = 10;
const turnMs = TURN_MIN * MINUTE_MS;

export const isLive = (r: Reservation) => r.status === "booked" || r.status === "seated";

/** True when the table is free for [start, start + duration) given bookings and who is sitting there now. */
export function tableFreeAt(state: State, tableId: string, start: number, now: number, ignoreResId?: string): boolean {
  const end = start + turnMs;
  const table = state.tables.find((t) => t.id === tableId);
  if (!table) return false;
  for (const r of state.reservations) {
    if (r.id === ignoreResId || r.tableId !== tableId || !isLive(r)) continue;
    if (start < r.start + r.durationMin * MINUTE_MS && end > r.start) return false;
  }
  if (table.state !== "free") {
    const seatedAt = table.seatedAt ?? now;
    if (start < seatedAt + turnMs && end > seatedAt) return false;
  }
  return true;
}

/** The smallest suitable free table: seats the party without wasting a big table. */
export function pickTable(state: State, party: number, start: number, now: number, ignoreResId?: string): Table | null {
  const fits = state.tables
    .filter((t) => t.seats >= party && t.seats <= party + 2 && tableFreeAt(state, t.id, start, now, ignoreResId))
    .sort((a, b) => a.seats - b.seats || a.id.localeCompare(b.id, "en", { numeric: true }));
  return fits[0] ?? null;
}

export interface Slot {
  start: number;
  available: boolean;
  tableId: string | null;
}

/** Half-hourly seatings for a day offset (0 = today), with availability worked out from the tables. */
export function slotsForDay(state: State, dayOffset: number, party: number, now: number): Slot[] {
  const p = sydneyParts(now);
  const hours = hoursOn(sydneyTs(p.y, p.m, p.d + dayOffset, 12, 0));
  if (!hours) return [];
  const out: Slot[] = [];
  for (let m = hours.open; m <= hours.close - TURN_MIN; m += 30) {
    const start = sydneyTs(p.y, p.m, p.d + dayOffset, Math.floor(m / 60), m % 60);
    if (start < now + 30 * MINUTE_MS) continue;
    const table = pickTable(state, party, start, now);
    out.push({ start, available: Boolean(table), tableId: table?.id ?? null });
  }
  return out;
}

export interface BookingInput {
  name: string;
  phone: string;
  email: string;
  party: number;
  start: number;
  notes: string;
}

export interface BookResult {
  state: State;
  reservation?: Reservation;
  errors?: Errors;
}

export function bookReservation(state: State, input: BookingInput, now: number): BookResult {
  const errors: Errors = { ...validateContact(input) };
  if (!Number.isInteger(input.party) || input.party < 1 || input.party > MAX_PARTY) errors.party = `We seat parties of 1 to ${MAX_PARTY} online.`;
  if (!input.start) errors.time = "Choose a time.";
  if (Object.keys(errors).length) return { state, errors };
  const table = pickTable(state, input.party, input.start, now);
  if (!table) return { state, errors: { time: "Sorry, that time has just been taken. Please pick another." } };
  const res: Reservation = {
    id: `r-${state.idCounter + 1}`,
    ref: `ER-${state.nextResNo}`,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    party: input.party,
    start: input.start,
    durationMin: TURN_MIN,
    tableId: table.id,
    status: "booked",
    notes: input.notes.trim().slice(0, 200),
    createdAt: now,
  };
  return { reservation: res, state: { ...state, reservations: [...state.reservations, res], nextResNo: state.nextResNo + 1, idCounter: state.idCounter + 1 } };
}

const patchTable = (state: State, id: string, change: Partial<Table>): State => ({
  ...state,
  tables: state.tables.map((t) => (t.id === id ? { ...t, ...change } : t)),
});
const patchRes = (state: State, id: string, change: Partial<Reservation>): State => ({
  ...state,
  reservations: state.reservations.map((r) => (r.id === id ? { ...r, ...change } : r)),
});

export interface ActionResult {
  state: State;
  error?: string;
}

/** Check a reservation in: seats the party at its table (or the chosen one). */
export function seatReservation(state: State, resId: string, now: number, tableId?: string): ActionResult {
  const res = state.reservations.find((r) => r.id === resId);
  if (!res || res.status !== "booked") return { state, error: "That booking can't be seated." };
  const id = tableId ?? res.tableId;
  const table = state.tables.find((t) => t.id === id);
  if (!table) return { state, error: "Choose a table first." };
  if (table.state !== "free") return { state, error: `${table.name} is occupied right now.` };
  if (table.seats < res.party) return { state, error: `${table.name} only seats ${table.seats}.` };
  const next = patchTable(state, table.id, { state: "seated", party: res.party, seatedAt: now, resId });
  return { state: patchRes(next, resId, { status: "seated", tableId: table.id }) };
}

export function assignTable(state: State, resId: string, tableId: string, now: number): ActionResult {
  const res = state.reservations.find((r) => r.id === resId);
  const table = state.tables.find((t) => t.id === tableId);
  if (!res || !table) return { state };
  if (table.seats < res.party) return { state, error: `${table.name} only seats ${table.seats}.` };
  if (!tableFreeAt(state, tableId, res.start, now, resId)) return { state, error: `${table.name} is already taken at that time.` };
  return { state: patchRes(state, resId, { tableId }) };
}

export function setReservationStatus(state: State, resId: string, status: Extract<ReservationStatus, "no-show" | "cancelled" | "completed">): State {
  const res = state.reservations.find((r) => r.id === resId);
  if (!res || !isLive(res)) return state;
  const freed = state.tables.find((t) => t.resId === resId);
  const next = freed ? patchTable(state, freed.id, { state: "free", party: 0, seatedAt: null, resId: null }) : state;
  return patchRes(next, resId, { status });
}

export function seatWalkIn(state: State, tableId: string, party: number, now: number): ActionResult {
  const table = state.tables.find((t) => t.id === tableId);
  if (!table) return { state };
  if (table.state !== "free") return { state, error: `${table.name} is occupied.` };
  if (!Number.isInteger(party) || party < 1) return { state, error: "Enter how many guests." };
  if (party > table.seats) return { state, error: `${table.name} only seats ${table.seats}.` };
  return { state: patchTable(state, tableId, { state: "seated", party, seatedAt: now, resId: null }) };
}

export const requestBill = (state: State, tableId: string): State =>
  state.tables.some((t) => t.id === tableId && t.state === "seated") ? patchTable(state, tableId, { state: "bill" }) : state;

/** Clear a table. With an amount, records the settled bill as a completed dine-in order (adds revenue). */
export function closeTable(state: State, tableId: string, now: number, amount: number): ActionResult {
  const table = state.tables.find((t) => t.id === tableId);
  if (!table || table.state === "free") return { state };
  if (!Number.isFinite(amount) || amount < 0) return { state, error: "Enter the bill amount." };
  let next = patchTable(state, tableId, { state: "free", party: 0, seatedAt: null, resId: null });
  if (table.resId) next = patchRes(next, table.resId, { status: "completed" });
  if (amount > 0) {
    const order: Order = {
      id: `o-${state.idCounter + 1}`,
      number: `EO-${state.nextOrderNo}`,
      channel: "dine-in",
      status: "completed",
      payment: "paid",
      items: [{ id: `l-${state.idCounter + 1}`, dishId: "d-bill", name: `Table bill, ${table.name}`, unit: amount, qty: 1, extras: [], diet: [], note: "" }],
      ticks: {},
      customer: { name: table.name, phone: "", email: "" },
      slot: null,
      placedAt: table.seatedAt ?? now,
      updatedAt: now,
      etaAt: now,
      subtotal: amount,
      discount: 0,
      deliveryFee: 0,
      total: amount,
      notes: "",
      covers: table.party,
      fresh: false,
      timeline: [{ status: "completed", at: now }],
    };
    next = { ...next, orders: [order, ...next.orders], nextOrderNo: next.nextOrderNo + 1, idCounter: next.idCounter + 1 };
  }
  return { state: next };
}

export type DisplayState = "free" | "seated" | "bill" | "reserved";

/** What the floor plan shows: a free table with a booking starting soon reads as reserved. */
export function displayState(state: State, table: Table, now: number): DisplayState {
  if (table.state !== "free") return table.state;
  const soon = state.reservations.some(
    (r) => r.tableId === table.id && r.status === "booked" && r.start <= now + 60 * MINUTE_MS && r.start + r.durationMin * MINUTE_MS > now,
  );
  return soon ? "reserved" : "free";
}
