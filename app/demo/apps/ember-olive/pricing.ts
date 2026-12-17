import type { CartLine, Channel, Dish, State } from "./types";
import { COVERAGE, DELIVERY_FEE, FREE_DELIVERY_OVER, MIN_DELIVERY, PICKUP_LEAD_MIN, PROMOS } from "./data";
import { hoursOn, minutesIntoDay, sydneyParts, sydneyTs, MINUTE_MS } from "./time";

export const round2 = (n: number) => Math.round(n * 100) / 100;
const MAX_LINE_QTY = 20;

/* ---- stock and availability ------------------------------------------------------------------- */

/** How many portions of a dish the kitchen can still make. 0 when 86'd, missing or out of an ingredient. */
export function remainingPortions(state: State, dishId: string): number {
  const dish = state.menu.find((d) => d.id === dishId);
  if (!dish || !dish.available) return 0;
  const recipe = state.recipes[dishId];
  if (!recipe) return MAX_LINE_QTY;
  let min = MAX_LINE_QTY;
  for (const [ingId, per] of Object.entries(recipe)) {
    const ing = state.ingredients.find((i) => i.id === ingId);
    if (!ing) continue;
    min = Math.min(min, Math.floor((ing.stock + 1e-9) / per));
  }
  return Math.max(0, min);
}

export const isSoldOut = (state: State, dishId: string) => remainingPortions(state, dishId) < 1;

/** Why a dish cannot be ordered, or null when it can. */
export function soldOutReason(state: State, dishId: string): string | null {
  const dish = state.menu.find((d) => d.id === dishId);
  if (!dish) return "No longer on the menu";
  if (!dish.available) return "Sold out tonight";
  if (remainingPortions(state, dishId) >= 1) return null;
  return "Sold out tonight";
}

/** Which ingredient ran out for an auto-86'd dish (for the admin). */
export function limitingIngredient(state: State, dishId: string): string | null {
  const recipe = state.recipes[dishId];
  if (!recipe) return null;
  for (const [ingId, per] of Object.entries(recipe)) {
    const ing = state.ingredients.find((i) => i.id === ingId);
    if (ing && ing.stock + 1e-9 < per) return ing.name;
  }
  return null;
}

export const cartQty = (cart: CartLine[], dishId: string, exceptLineId?: string) =>
  cart.filter((l) => l.dishId === dishId && l.id !== exceptLineId).reduce((n, l) => n + l.qty, 0);

/* ---- building cart lines ---------------------------------------------------------------------- */

export interface LineChoices {
  choiceId?: string;
  extraIds: string[];
  diet: string[];
  note: string;
  qty: number;
}

export function buildLine(dish: Dish, c: LineChoices, id: string): CartLine {
  const choice = dish.choices?.find((x) => x.id === c.choiceId) ?? dish.choices?.[0];
  const extras = (dish.extras ?? []).filter((x) => c.extraIds.includes(x.id));
  const unit = dish.price + (choice?.price ?? 0) + extras.reduce((n, x) => n + x.price, 0);
  return {
    id,
    dishId: dish.id,
    name: dish.name,
    unit: round2(unit),
    qty: Math.max(1, Math.min(MAX_LINE_QTY, Math.round(c.qty))),
    choice: choice?.label,
    extras: extras.map((x) => x.label),
    diet: [...c.diet],
    note: c.note.trim().slice(0, 140),
  };
}

const lineKey = (l: CartLine) => [l.dishId, l.choice ?? "", [...l.extras].sort().join("+"), [...l.diet].sort().join("+"), l.note].join("|");

export interface CartResult {
  state: State;
  error?: string;
}

/** Add a line (merging an identical one), or replace `replaceId` when editing. Respects stock. */
export function addToCart(state: State, line: CartLine, replaceId?: string): CartResult {
  const remaining = remainingPortions(state, line.dishId);
  const others = cartQty(state.cart, line.dishId, replaceId);
  if (remaining < 1) return { state, error: `${line.name} is sold out.` };
  const room = remaining - others;
  if (room < 1) return { state, error: `You already have every ${line.name} we can make tonight in your cart.` };
  const qty = Math.min(line.qty, room);
  const clamped = qty < line.qty;
  let cart: CartLine[];
  if (replaceId) {
    cart = state.cart.map((l) => (l.id === replaceId ? { ...line, id: replaceId, qty } : l));
  } else {
    const twin = state.cart.find((l) => lineKey(l) === lineKey(line));
    cart = twin
      ? state.cart.map((l) => (l.id === twin.id ? { ...l, qty: Math.min(l.qty + qty, room + l.qty) } : l))
      : [...state.cart, { ...line, qty }];
  }
  return { state: { ...state, cart }, error: clamped ? `Only ${room} more ${line.name} available, so we added ${qty}.` : undefined };
}

export function setLineQty(state: State, lineId: string, qty: number): CartResult {
  const line = state.cart.find((l) => l.id === lineId);
  if (!line) return { state };
  if (qty < 1) return { state: { ...state, cart: state.cart.filter((l) => l.id !== lineId) } };
  const room = remainingPortions(state, line.dishId) - cartQty(state.cart, line.dishId, lineId);
  const next = Math.min(qty, room, MAX_LINE_QTY);
  const error = next < qty ? `Only ${Math.max(0, next)} ${line.name} left tonight.` : undefined;
  if (next < 1) return { state: { ...state, cart: state.cart.filter((l) => l.id !== lineId) }, error };
  return { state: { ...state, cart: state.cart.map((l) => (l.id === lineId ? { ...l, qty: next } : l)) }, error };
}

export const removeLine = (state: State, lineId: string): State => ({ ...state, cart: state.cart.filter((l) => l.id !== lineId) });
export const clearCart = (state: State): State => ({ ...state, cart: [] });
export const cartCount = (cart: CartLine[]) => cart.reduce((n, l) => n + l.qty, 0);

/* ---- pricing ---------------------------------------------------------------------------------- */

export interface Pricing {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  gst: number;
  promoError?: string;
  promoLabel?: string;
  minDeliveryShort: number;
  freeDeliveryAway: number;
}

export function priceCart(cart: CartLine[], mode: Channel, promo?: string): Pricing {
  const subtotal = round2(cart.reduce((n, l) => n + l.unit * l.qty, 0));
  let discount = 0;
  let promoError: string | undefined;
  let promoLabel: string | undefined;
  const code = (promo ?? "").trim().toUpperCase();
  if (code) {
    const p = PROMOS[code];
    if (!p) promoError = "That code isn't valid. Try EMBER10.";
    else if (subtotal < p.minSpend) promoError = `Spend ${"$" + p.minSpend} or more to use ${code}.`;
    else {
      discount = round2(p.percent ? (subtotal * p.percent) / 100 : Math.min(p.flat ?? 0, subtotal));
      promoLabel = `${code}: ${p.label}`;
    }
  }
  const delivering = mode === "delivery" && subtotal > 0;
  const deliveryFee = delivering && subtotal < FREE_DELIVERY_OVER ? DELIVERY_FEE : 0;
  const total = round2(subtotal - discount + deliveryFee);
  return {
    subtotal,
    discount,
    deliveryFee,
    total,
    gst: round2(total / 11),
    promoError,
    promoLabel,
    minDeliveryShort: delivering && subtotal < MIN_DELIVERY ? round2(MIN_DELIVERY - subtotal) : 0,
    freeDeliveryAway: delivering && subtotal < FREE_DELIVERY_OVER ? round2(FREE_DELIVERY_OVER - subtotal) : 0,
  };
}

/* ---- validation ------------------------------------------------------------------------------- */

export type Errors = Record<string, string>;

export function validateContact(c: { name: string; phone: string; email: string }): Errors {
  const e: Errors = {};
  if (c.name.trim().length < 2) e.name = "Enter your name.";
  if (!/^\+?[\d\s()-]{8,}$/.test(c.phone.trim()) || c.phone.replace(/\D/g, "").length < 8) e.phone = "Enter a phone number, for example 02 5550 0123.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email.trim())) e.email = "Enter a valid email address.";
  return e;
}

export function findSuburb(input: string): string | null {
  const key = input.trim().toLowerCase();
  return Object.keys(COVERAGE).find((s) => s.toLowerCase() === key) ?? null;
}

export function validateAddress(a: { street: string; suburb: string; postcode: string }): Errors {
  const e: Errors = {};
  if (a.street.trim().length < 5 || !/\d/.test(a.street)) e.street = "Enter a street address with the number, for example 14 King Street.";
  const suburb = findSuburb(a.suburb);
  if (!a.suburb.trim()) e.suburb = "Enter your suburb.";
  else if (!suburb) e.suburb = `Sorry, we don't deliver to ${a.suburb.trim()} yet. We cover the Inner West: ${Object.keys(COVERAGE).slice(0, 5).join(", ")} and more.`;
  if (!/^\d{4}$/.test(a.postcode.trim())) e.postcode = "Enter a 4 digit postcode.";
  else if (suburb && COVERAGE[suburb] !== a.postcode.trim()) e.postcode = `${suburb} is ${COVERAGE[suburb]}.`;
  return e;
}

export function luhn(number: string): boolean {
  const digits = number.replace(/\s|-/g, "");
  if (!/^\d{12,19}$/.test(digits)) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function validateCard(c: { number: string; name: string; expiry: string; cvc: string }, now: number): Errors {
  const e: Errors = {};
  if (!luhn(c.number)) e.number = "That card number doesn't look right. Use 4242 4242 4242 4242 for the demo.";
  if (c.name.trim().length < 2) e.cardName = "Enter the name on the card.";
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(c.expiry.trim());
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) e.expiry = "Use MM/YY.";
  else {
    const p = sydneyParts(now);
    const year = 2000 + Number(m[2]);
    if (year < p.y || (year === p.y && Number(m[1]) < p.m + 1)) e.expiry = "That card has expired.";
  }
  if (!/^\d{3,4}$/.test(c.cvc.trim())) e.cvc = "3 or 4 digits.";
  return e;
}

/** The simulated card network. 4000 0000 0000 0002 is always declined. */
export function cardOutcome(number: string): "ok" | "declined" {
  return number.replace(/\D/g, "") === "4000000000000002" ? "declined" : "ok";
}

/* ---- pickup slots ----------------------------------------------------------------------------- */

/** 15-minute pickup or delivery slots: today's remaining service, or the next service day. */
export function pickupSlots(now: number): number[] {
  const p = sydneyParts(now);
  const earliest = now + PICKUP_LEAD_MIN * MINUTE_MS;
  for (let i = 0; i < 8; i += 1) {
    const base = sydneyTs(p.y, p.m, p.d + i, 12, 0);
    const hours = hoursOn(base);
    if (!hours) continue;
    let from = hours.open;
    if (i === 0) from = Math.max(from, Math.ceil(minutesIntoDay(earliest) / 15) * 15);
    const out: number[] = [];
    for (let m = from; m <= hours.close - 15 && out.length < 24; m += 15) {
      const at = sydneyTs(p.y, p.m, p.d + i, Math.floor(m / 60), m % 60);
      if (at >= earliest) out.push(at);
    }
    if (out.length) return out;
  }
  return [];
}
