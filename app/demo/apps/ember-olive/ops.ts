import type { Category, Dish, Role, Shift, Staff, State, Tag } from "./types";
import type { Errors } from "./pricing";
import { round2 } from "./pricing";
import { dayKey, weekStart } from "./time";

/* ---- inventory -------------------------------------------------------------------------------- */

const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function receiveStock(state: State, id: string, qty: number): State {
  if (!(qty > 0)) return state;
  return { ...state, ingredients: state.ingredients.map((i) => (i.id === id ? { ...i, stock: round3(i.stock + qty) } : i)) };
}

/** Stock take: set the counted amount. */
export function setStock(state: State, id: string, value: number): State {
  if (!(value >= 0)) return state;
  return { ...state, ingredients: state.ingredients.map((i) => (i.id === id ? { ...i, stock: round3(value) } : i)) };
}

/** Standing order arrives: everything below par goes back up to par. */
export const topUpToPar = (state: State): State => ({
  ...state,
  ingredients: state.ingredients.map((i) => (i.stock < i.par ? { ...i, stock: i.par } : i)),
});

/* ---- menu ------------------------------------------------------------------------------------- */

export interface DishInput {
  name: string;
  price: number;
  desc: string;
  cat: Category;
  tags: Tag[];
}

export function validateDish(input: DishInput): Errors {
  const e: Errors = {};
  if (input.name.trim().length < 2) e.name = "Give the dish a name.";
  if (!(input.price > 0) || input.price > 500) e.price = "Enter a price between $0.01 and $500.";
  if (input.desc.trim().length < 5) e.desc = "Add a short description.";
  return e;
}

const ART: Record<Category, Dish["art"]> = { share: "soft", fire: "meat", pasta: "pasta", sides: "greens", dessert: "cake", drinks: "wine" };

export function addDish(state: State, input: DishInput): State {
  const dish: Dish = {
    id: `d-new-${state.idCounter + 1}`,
    name: input.name.trim(),
    price: round2(input.price),
    desc: input.desc.trim(),
    cat: input.cat,
    tags: input.tags,
    art: ART[input.cat],
    available: true,
  };
  return { ...state, menu: [...state.menu, dish], idCounter: state.idCounter + 1 };
}

export const updateDish = (state: State, id: string, input: DishInput): State => ({
  ...state,
  menu: state.menu.map((d) =>
    d.id === id ? { ...d, name: input.name.trim(), price: round2(input.price), desc: input.desc.trim(), cat: input.cat, tags: input.tags } : d,
  ),
});

export const toggleDish = (state: State, id: string): State => ({
  ...state,
  menu: state.menu.map((d) => (d.id === id ? { ...d, available: !d.available } : d)),
});

/** Remove a dish from the menu, the recipes and any customer cart. Past orders keep their lines. */
export function deleteDish(state: State, id: string): State {
  const recipes = { ...state.recipes };
  delete recipes[id];
  return { ...state, menu: state.menu.filter((d) => d.id !== id), recipes, cart: state.cart.filter((l) => l.dishId !== id) };
}

/* ---- roster ----------------------------------------------------------------------------------- */

export const weekKeyOf = (ts: number, offset = 0) => dayKey(weekStart(ts, offset));
export const OVERTIME_AFTER = 38;
export const LONG_DAY_HOURS = 10;

export interface ShiftInput {
  staffId: string;
  day: number;
  start: number;
  end: number;
}

export function validateShift(input: ShiftInput): string | null {
  if (!(input.end > input.start)) return "The shift must finish after it starts.";
  if (input.end - input.start < 60) return "Shifts are at least one hour.";
  if (input.end - input.start > 14 * 60) return "Shifts can't be longer than 14 hours.";
  return null;
}

export interface RosterResult {
  state: State;
  error?: string;
}

export function addShift(state: State, key: string, input: ShiftInput): RosterResult {
  const error = validateShift(input);
  if (error) return { state, error };
  const shift: Shift = { id: `sh-${state.idCounter + 1}`, ...input };
  return { state: { ...state, rosters: { ...state.rosters, [key]: [...(state.rosters[key] ?? []), shift] }, idCounter: state.idCounter + 1 } };
}

export function updateShift(state: State, key: string, id: string, input: ShiftInput): RosterResult {
  const error = validateShift(input);
  if (error) return { state, error };
  return { state: { ...state, rosters: { ...state.rosters, [key]: (state.rosters[key] ?? []).map((s) => (s.id === id ? { ...s, ...input } : s)) } } };
}

export const removeShift = (state: State, key: string, id: string): State => ({
  ...state,
  rosters: { ...state.rosters, [key]: (state.rosters[key] ?? []).filter((s) => s.id !== id) },
});

/** Copy last week's shifts into this week, replacing what is there. */
export function copyLastWeek(state: State, key: string, previousKey: string): RosterResult {
  const previous = state.rosters[previousKey] ?? [];
  if (previous.length === 0) return { state, error: "Last week has no shifts to copy." };
  const shifts = previous.map((s, i) => ({ ...s, id: `sh-${state.idCounter + 1 + i}` }));
  return { state: { ...state, rosters: { ...state.rosters, [key]: shifts }, idCounter: state.idCounter + previous.length } };
}

export interface Warning {
  staffId: string;
  kind: "clash" | "overtime" | "long-day";
  text: string;
}

export interface RosterStats {
  perStaff: Record<string, { hours: number; cost: number; overtimeHours: number }>;
  perDay: { hours: number; cost: number }[];
  perRole: Record<Role, { hours: number; cost: number }>;
  totalHours: number;
  totalCost: number;
  warnings: Warning[];
  clashIds: Set<string>;
}

const hoursOf = (s: Shift) => (s.end - s.start) / 60;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function rosterStats(shifts: Shift[], staff: Staff[]): RosterStats {
  const perStaff: RosterStats["perStaff"] = {};
  const perDay = DAYS.map(() => ({ hours: 0, cost: 0 }));
  const perRole: RosterStats["perRole"] = { kitchen: { hours: 0, cost: 0 }, floor: { hours: 0, cost: 0 }, bar: { hours: 0, cost: 0 } };
  const warnings: Warning[] = [];
  const clashIds = new Set<string>();
  for (const person of staff) {
    const mine = shifts.filter((s) => s.staffId === person.id);
    const hours = mine.reduce((n, s) => n + hoursOf(s), 0);
    const overtimeHours = Math.max(0, hours - OVERTIME_AFTER);
    const cost = round2((hours - overtimeHours) * person.rate + overtimeHours * person.rate * 1.5);
    perStaff[person.id] = { hours: round2(hours), cost, overtimeHours: round2(overtimeHours) };
    perRole[person.role].hours += hours;
    perRole[person.role].cost += cost;
    if (overtimeHours > 0) warnings.push({ staffId: person.id, kind: "overtime", text: `${person.name} is rostered ${round2(hours)} h, ${round2(overtimeHours)} h over ${OVERTIME_AFTER} h.` });
    for (let day = 0; day < 7; day += 1) {
      const today = mine.filter((s) => s.day === day).sort((a, b) => a.start - b.start);
      let dayHours = 0;
      for (let i = 0; i < today.length; i += 1) {
        dayHours += hoursOf(today[i]);
        const next = today[i + 1];
        if (next && next.start < today[i].end) {
          clashIds.add(today[i].id);
          clashIds.add(next.id);
          warnings.push({ staffId: person.id, kind: "clash", text: `${person.name} has overlapping shifts on ${DAYS[day]}.` });
        }
      }
      if (dayHours > LONG_DAY_HOURS) warnings.push({ staffId: person.id, kind: "long-day", text: `${person.name} works ${round2(dayHours)} h on ${DAYS[day]}.` });
    }
    for (const s of mine) {
      perDay[s.day].hours += hoursOf(s);
      perDay[s.day].cost += hoursOf(s) * person.rate;
    }
  }
  const totalHours = Object.values(perStaff).reduce((n, p) => n + p.hours, 0);
  const totalCost = Object.values(perStaff).reduce((n, p) => n + p.cost, 0);
  return { perStaff, perDay: perDay.map((d) => ({ hours: round2(d.hours), cost: round2(d.cost) })), perRole, totalHours: round2(totalHours), totalCost: round2(totalCost), warnings, clashIds };
}
