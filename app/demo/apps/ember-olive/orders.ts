import type { CartLine, Channel, Ingredient, Order, OrderStatus, State } from "./types";
import { cartCount, priceCart, remainingPortions, validateAddress, validateContact, findSuburb, round2 } from "./pricing";
import type { Errors } from "./pricing";
import { MINUTE_MS, dayStart, hourOf } from "./time";
import { MIN_DELIVERY } from "./data";

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { received: "preparing", preparing: "ready", ready: "completed" };
export const ACTIVE: OrderStatus[] = ["received", "preparing", "ready"];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  received: "Received",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Declined",
};

export const nextStatus = (s: OrderStatus): OrderStatus | undefined => NEXT[s];

/** Customer-facing label: "Ready for pickup" or "Out for delivery". */
export function customerStatusLabel(o: Pick<Order, "status" | "channel">): string {
  if (o.status === "ready") return o.channel === "delivery" ? "Out for delivery" : "Ready for pickup";
  return STATUS_LABEL[o.status];
}

export function nextAction(o: Pick<Order, "status" | "channel">): string | null {
  switch (o.status) {
    case "received":
      return "Accept and fire";
    case "preparing":
      return "Ready to pass";
    case "ready":
      return o.channel === "delivery" ? "Mark delivered" : "Hand over";
    default:
      return null;
  }
}

/* ---- stock ------------------------------------------------------------------------------------ */

function adjustStock(ingredients: Ingredient[], recipes: State["recipes"], items: CartLine[], sign: 1 | -1): Ingredient[] {
  const delta: Record<string, number> = {};
  for (const line of items) {
    const recipe = recipes[line.dishId];
    if (!recipe) continue;
    for (const [id, per] of Object.entries(recipe)) delta[id] = (delta[id] ?? 0) + per * line.qty * sign;
  }
  return ingredients.map((i) => {
    const d = delta[i.id];
    if (!d) return i;
    return { ...i, stock: round3(Math.max(0, i.stock - d)) };
  });
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

/* ---- placing ---------------------------------------------------------------------------------- */

export interface CheckoutInput {
  mode: Extract<Channel, "pickup" | "delivery">;
  slot: number | null;
  customer: { name: string; phone: string; email: string };
  address?: { street: string; suburb: string; postcode: string; notes: string };
  promo?: string;
  notes: string;
  payNow: boolean;
}

export interface PlaceResult {
  state: State;
  order?: Order;
  errors?: Errors;
}

export function estimateEtaMinutes(state: State, mode: Channel): number {
  const queue = state.orders.filter((o) => o.status === "received" || o.status === "preparing").length;
  return Math.min(45, 16 + queue * 3) + (mode === "delivery" ? 14 : 0);
}

export function placeOrder(state: State, input: CheckoutInput, now: number): PlaceResult {
  const errors: Errors = { ...validateContact(input.customer) };
  if (state.cart.length === 0) errors.cart = "Your cart is empty.";
  for (const line of state.cart) {
    const room = remainingPortions(state, line.dishId);
    const qty = state.cart.filter((l) => l.dishId === line.dishId).reduce((n, l) => n + l.qty, 0);
    if (qty > room) {
      errors.cart = room < 1 ? `${line.name} just sold out. Please remove it from your cart.` : `Only ${room} ${line.name} left tonight.`;
      break;
    }
  }
  if (input.mode === "delivery") {
    Object.assign(errors, validateAddress(input.address ?? { street: "", suburb: "", postcode: "" }));
  }
  const price = priceCart(state.cart, input.mode, input.promo);
  if (price.promoError) errors.promo = price.promoError;
  if (input.mode === "delivery" && price.minDeliveryShort > 0) errors.cart = `Delivery needs a minimum of $${MIN_DELIVERY}. Add $${price.minDeliveryShort.toFixed(2)} more.`;
  if (Object.keys(errors).length) return { state, errors };

  const id = `o-${state.idCounter + 1}`;
  const minutes = estimateEtaMinutes(state, input.mode);
  const order: Order = {
    id,
    number: `EO-${state.nextOrderNo}`,
    channel: input.mode,
    status: "received",
    payment: input.payNow ? "paid" : "unpaid",
    items: state.cart.map((l) => ({ ...l })),
    ticks: {},
    customer: { name: input.customer.name.trim(), phone: input.customer.phone.trim(), email: input.customer.email.trim() },
    address:
      input.mode === "delivery" && input.address
        ? { street: input.address.street.trim(), suburb: findSuburb(input.address.suburb) ?? input.address.suburb.trim(), postcode: input.address.postcode.trim(), notes: input.address.notes.trim() }
        : undefined,
    slot: input.slot,
    placedAt: now,
    updatedAt: now,
    etaAt: input.slot ?? now + minutes * MINUTE_MS,
    subtotal: price.subtotal,
    discount: price.discount,
    deliveryFee: price.deliveryFee,
    total: price.total,
    promo: price.discount > 0 ? (input.promo ?? "").trim().toUpperCase() : undefined,
    notes: input.notes.trim().slice(0, 200),
    fresh: true,
    timeline: [{ status: "received", at: now }],
  };
  return {
    order,
    state: {
      ...state,
      orders: [order, ...state.orders],
      ingredients: adjustStock(state.ingredients, state.recipes, order.items, 1),
      nextOrderNo: state.nextOrderNo + 1,
      idCounter: state.idCounter + 1,
      mine: [id, ...state.mine],
      cart: [],
    },
  };
}

/* ---- status changes --------------------------------------------------------------------------- */

function patch(state: State, id: string, change: (o: Order) => Order): State {
  return { ...state, orders: state.orders.map((o) => (o.id === id ? change(o) : o)) };
}

/** Move an order one step along: received, preparing, ready, completed. Used by the KDS and Orders. */
export function advanceOrder(state: State, id: string, now: number): State {
  const order = state.orders.find((o) => o.id === id);
  const to = order ? NEXT[order.status] : undefined;
  if (!order || !to) return state;
  return patch(state, id, (o) => ({
    ...o,
    status: to,
    updatedAt: now,
    fresh: false,
    ticks: to === "completed" ? Object.fromEntries(o.items.map((l) => [l.id, true])) : o.ticks,
    timeline: [...o.timeline, { status: to, at: now }],
  }));
}

/** Cancel (customer, while received) or decline (kitchen). Returns the stock and refunds a paid order. */
export function cancelOrder(state: State, id: string, status: "cancelled" | "rejected", reason: string, now: number): State {
  const order = state.orders.find((o) => o.id === id);
  if (!order || !ACTIVE.includes(order.status)) return state;
  return {
    ...patch(state, id, (o) => ({
      ...o,
      status,
      updatedAt: now,
      fresh: false,
      payment: o.payment === "paid" ? "refunded" : o.payment,
      cancelReason: reason,
      timeline: [...o.timeline, { status, at: now }],
    })),
    ingredients: adjustStock(state.ingredients, state.recipes, order.items, -1),
  };
}

export function tickLine(state: State, orderId: string, lineId: string): State {
  return patch(state, orderId, (o) => ({ ...o, ticks: { ...o.ticks, [lineId]: !o.ticks[lineId] } }));
}

export const markPaid = (state: State, id: string, now: number): State =>
  patch(state, id, (o) => (o.payment === "unpaid" ? { ...o, payment: "paid", updatedAt: now } : o));

export const refundOrder = (state: State, id: string, now: number): State =>
  patch(state, id, (o) => (o.payment === "paid" ? { ...o, payment: "refunded", updatedAt: now } : o));

export const acknowledgeOrders = (state: State): State =>
  state.orders.some((o) => o.fresh) ? { ...state, orders: state.orders.map((o) => (o.fresh ? { ...o, fresh: false } : o)) } : state;

/* ---- reading ---------------------------------------------------------------------------------- */

export function findOrderByNumber(state: State, text: string): Order | undefined {
  const digits = text.replace(/\D/g, "");
  if (!digits) return undefined;
  return state.orders.find((o) => o.number === `EO-${digits}`);
}

export const revenueOf = (o: Order) => (o.status === "completed" && o.payment !== "refunded" ? o.total : 0);

export const isToday = (ts: number, now: number) => ts >= dayStart(now) && ts < dayStart(now, 1);

export interface TodayStats {
  revenue: number;
  completed: number;
  avgTicket: number;
  covers: number;
  byStatus: Record<OrderStatus, number>;
  inProgressValue: number;
  hourly: number[];
  hourlyRevenue: number[];
  target: number;
  orders: Order[];
}

export function todayStats(state: State, now: number): TodayStats {
  const orders = state.orders.filter((o) => isToday(o.placedAt, now));
  const byStatus: Record<OrderStatus, number> = { received: 0, preparing: 0, ready: 0, completed: 0, cancelled: 0, rejected: 0 };
  const hourly = new Array<number>(24).fill(0);
  const hourlyRevenue = new Array<number>(24).fill(0);
  let revenue = 0;
  let completed = 0;
  let covers = 0;
  let inProgressValue = 0;
  for (const o of orders) {
    byStatus[o.status] += 1;
    if (o.status !== "cancelled" && o.status !== "rejected") hourly[hourOf(o.placedAt)] += 1;
    const r = revenueOf(o);
    if (r > 0) {
      revenue += r;
      completed += 1;
      hourlyRevenue[hourOf(o.updatedAt)] += r;
      covers += o.channel === "dine-in" ? (o.covers ?? 0) : 0;
    }
    if (ACTIVE.includes(o.status)) inProgressValue += o.total;
  }
  covers += state.tables.filter((t) => t.state !== "free").reduce((n, t) => n + t.party, 0);
  revenue = round2(revenue);
  return {
    revenue,
    completed,
    avgTicket: completed ? round2(revenue / completed) : 0,
    covers,
    byStatus,
    inProgressValue: round2(inProgressValue),
    hourly,
    hourlyRevenue,
    target: state.target,
    orders,
  };
}

export interface DayPoint {
  day: number;
  revenue: number;
  orders: number;
  dineIn: number;
  pickup: number;
  delivery: number;
}

/** The last `days` days of revenue: seeded history plus today computed from live orders. */
export function dailySeries(state: State, days: number, now: number): DayPoint[] {
  const today = dayStart(now);
  const past = state.history.filter((h) => h.day < today).slice(-(days - 1));
  const t = todayStats(state, now);
  const split = { dineIn: 0, pickup: 0, delivery: 0 };
  for (const o of t.orders) {
    const r = revenueOf(o);
    if (o.channel === "dine-in") split.dineIn += r;
    else if (o.channel === "pickup") split.pickup += r;
    else split.delivery += r;
  }
  return [...past, { day: today, revenue: t.revenue, orders: t.completed, ...split }];
}

export function channelSplit(series: DayPoint[]) {
  const sum = (k: "dineIn" | "pickup" | "delivery") => round2(series.reduce((n, d) => n + d[k], 0));
  return [
    { channel: "Dine-in", value: sum("dineIn") },
    { channel: "Pickup", value: sum("pickup") },
    { channel: "Delivery", value: sum("delivery") },
  ];
}

/** Best sellers: seeded baseline scaled to the range, plus quantities ordered through the system. */
export function topDishes(state: State, days: number, limit = 8) {
  const qty: Record<string, number> = {};
  for (const [id, n] of Object.entries(state.dishBase)) qty[id] = Math.round((n * days) / 14);
  for (const o of state.orders) {
    if (o.status === "cancelled" || o.status === "rejected") continue;
    for (const l of o.items) if (l.dishId !== "d-bill") qty[l.dishId] = (qty[l.dishId] ?? 0) + l.qty;
  }
  return Object.entries(qty)
    .map(([id, n]) => ({ id, name: state.menu.find((d) => d.id === id)?.name ?? id, qty: n }))
    .filter((d) => state.menu.some((m) => m.id === d.id))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit);
}

export const itemCount = (o: Order) => cartCount(o.items);

export function stockLevel(i: Ingredient): "ok" | "low" | "critical" | "out" {
  if (i.stock <= 0.0001) return "out";
  if (i.stock <= i.par * 0.2) return "critical";
  if (i.stock <= i.par * 0.5) return "low";
  return "ok";
}
