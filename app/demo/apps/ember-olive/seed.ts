import type { CartLine, Channel, HistoryDay, Order, OrderStatus, Reservation, Shift, State } from "./types";
import { DISHES, INGREDIENTS, RECIPES, STAFF, TABLES } from "./data";
import { buildLine, round2 } from "./pricing";
import { MINUTE_MS, dayKey, dayStart, sydneyParts, sydneyTs, weekStart } from "./time";

const HOUR = 60 * MINUTE_MS;

/** A tiny deterministic generator so seeded history is stable. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

interface Spec {
  channel: Channel;
  status: OrderStatus;
  minutesAgo: number;
  name: string;
  items: [string, number, string?][];
  paid?: boolean;
  covers?: number;
  total?: number;
}

const BASE_REVENUE: Record<number, number> = { 0: 3400, 1: 0, 2: 2100, 3: 2350, 4: 2900, 5: 5200, 6: 6100 };

export function buildSeed(now: number): State {
  let counter = 0;
  const lineId = () => `sl-${(counter += 1)}`;
  const today = dayStart(now);

  const mkLines = (items: Spec["items"]): CartLine[] =>
    items.map(([dishId, qty, choice]) => {
      const dish = DISHES.find((d) => d.id === dishId);
      if (!dish) throw new Error(`Unknown dish ${dishId}`);
      return buildLine(dish, { choiceId: choice, extraIds: [], diet: [], note: "", qty }, lineId());
    });

  const specs: Spec[] = [
    { channel: "dine-in", status: "completed", minutesAgo: 190, name: "Table 5", items: [], covers: 4, total: 318 },
    { channel: "pickup", status: "completed", minutesAgo: 170, name: "Daniel Cho", items: [["d-ragu", 2, "main"], ["d-salad", 1]] },
    { channel: "delivery", status: "completed", minutesAgo: 150, name: "Sophie Ainsworth", items: [["d-chicken", 1], ["d-potato", 1], ["d-cake", 2]] },
    { channel: "dine-in", status: "completed", minutesAgo: 135, name: "Table 9", items: [], covers: 6, total: 462 },
    { channel: "pickup", status: "completed", minutesAgo: 120, name: "Rhys Mitchell", items: [["d-ribeye", 1, "mr"], ["d-broccolini", 1]] },
    { channel: "delivery", status: "completed", minutesAgo: 105, name: "Anika Rao", items: [["d-lamb", 1, "two"], ["d-sourdough", 1]] },
    { channel: "pickup", status: "completed", minutesAgo: 88, name: "Ella Whitford", items: [["d-gnocchi", 2], ["d-pav", 1]] },
    { channel: "dine-in", status: "completed", minutesAgo: 75, name: "Table 2", items: [], covers: 2, total: 164 },
    { channel: "delivery", status: "completed", minutesAgo: 60, name: "Callum Doyle", items: [["d-pork", 2], ["d-corn", 1]] },
    { channel: "pickup", status: "ready", minutesAgo: 22, name: "Hana Yoshida", items: [["d-linguine", 1], ["d-burrata", 1]], paid: true },
    { channel: "delivery", status: "preparing", minutesAgo: 14, name: "Marcus Bell", items: [["d-barra", 1, "half"], ["d-potato", 1], ["d-semillon", 2]], paid: true },
    { channel: "pickup", status: "preparing", minutesAgo: 9, name: "Isla McKenzie", items: [["d-ribeye", 2, "med"], ["d-salad", 1]], paid: true },
    { channel: "pickup", status: "received", minutesAgo: 1, name: "Noah Fitzgerald", items: [["d-prawns", 1, "six"], ["d-risotto", 1], ["d-soda", 2]], paid: false },
  ];

  const orders: Order[] = [];
  let orderNo = 1030;
  for (const s of specs) {
    orderNo += 1;
    const placedAt = Math.max(today + 5 * MINUTE_MS, now - s.minutesAgo * MINUTE_MS);
    const items = s.total
      ? [{ id: lineId(), dishId: "d-bill", name: `Table bill, ${s.name}`, unit: s.total, qty: 1, extras: [], diet: [], note: "" }]
      : mkLines(s.items);
    const subtotal = round2(items.reduce((n, l) => n + l.unit * l.qty, 0));
    const fee = s.channel === "delivery" && subtotal < 90 ? 8.5 : 0;
    const total = round2(subtotal + fee);
    const finished = s.status === "completed";
    const timeline: Order["timeline"] = [{ status: "received", at: placedAt }];
    if (s.status !== "received") timeline.push({ status: "preparing", at: placedAt + 3 * MINUTE_MS });
    if (s.status === "ready" || finished) timeline.push({ status: "ready", at: placedAt + 14 * MINUTE_MS });
    if (finished) timeline.push({ status: "completed", at: placedAt + 20 * MINUTE_MS });
    orders.push({
      id: `o-seed-${orderNo}`,
      number: `EO-${orderNo}`,
      channel: s.channel,
      status: s.status,
      payment: s.paid === false ? "unpaid" : "paid",
      items,
      ticks: {},
      customer: { name: s.name, phone: "02 5550 0123", email: "guest@example.com.au" },
      address: s.channel === "delivery" ? { street: "22 Union Street", suburb: "Newtown", postcode: "2042", notes: "" } : undefined,
      slot: null,
      placedAt,
      updatedAt: timeline[timeline.length - 1].at,
      etaAt: placedAt + (s.channel === "delivery" ? 40 : 25) * MINUTE_MS,
      subtotal,
      discount: 0,
      deliveryFee: fee,
      total,
      notes: "",
      covers: s.covers,
      fresh: false,
      timeline,
    });
  }
  orders.reverse();

  // Seeded history for the 13 previous days.
  const random = rng(7);
  const history: HistoryDay[] = [];
  for (let back = 13; back >= 1; back -= 1) {
    const day = dayStart(now, -back);
    const wd = sydneyParts(day + 12 * HOUR).wd;
    const revenue = round2((BASE_REVENUE[wd] ?? 0) * (0.9 + random() * 0.2));
    history.push({
      day,
      revenue,
      orders: Math.round(revenue / 64),
      dineIn: round2(revenue * 0.62),
      pickup: round2(revenue * 0.2),
      delivery: round2(revenue * 0.18),
    });
  }

  const slotToday = (m: number) => Math.ceil((now + m * MINUTE_MS) / (15 * MINUTE_MS)) * 15 * MINUTE_MS;
  const res = (n: number, name: string, party: number, start: number, tableId: string, notes = ""): Reservation => ({
    id: `r-seed-${n}`,
    ref: `ER-${2030 + n}`,
    name,
    phone: "0400 555 014",
    email: "guest@example.com.au",
    party,
    start,
    durationMin: 90,
    tableId,
    status: "booked",
    notes,
    createdAt: now - 3 * 24 * HOUR,
  });
  const p = sydneyParts(now);
  const evening = (offset: number, h: number, m = 0) => sydneyTs(p.y, p.m, p.d + offset, h, m);

  const tables = TABLES.map((t) => {
    if (t.id === "t1") return { ...t, state: "seated" as const, party: 2, seatedAt: now - 35 * MINUTE_MS };
    if (t.id === "t7") return { ...t, state: "bill" as const, party: 4, seatedAt: now - 82 * MINUTE_MS };
    if (t.id === "t11") return { ...t, state: "seated" as const, party: 6, seatedAt: now - 20 * MINUTE_MS };
    return t;
  });

  const monday = weekStart(now);
  const kitchen = (staffId: string, days: number[], start: number, end: number, prefix: string): Shift[] =>
    days.map((day) => ({ id: `${prefix}-${day}`, staffId, day, start, end }));
  const week = (prefix: string): Shift[] => [
    ...kitchen("s1", [1, 2, 3, 4, 5], 14 * 60, 22 * 60 + 30, `${prefix}a`),
    ...kitchen("s2", [3, 4, 5, 6], 15 * 60, 22 * 60, `${prefix}b`),
    ...kitchen("s3", [1, 2, 5, 6], 16 * 60, 22 * 60, `${prefix}c`),
    ...kitchen("s4", [2, 4, 5, 6], 16 * 60, 23 * 60, `${prefix}d`),
    ...kitchen("s5", [1, 3, 5, 6], 16 * 60 + 30, 22 * 60 + 30, `${prefix}e`),
    ...kitchen("s6", [3, 5, 6], 11 * 60 + 30, 18 * 60, `${prefix}f`),
    ...kitchen("s7", [2, 3, 4, 5, 6], 16 * 60, 22 * 60 + 30, `${prefix}g`),
    ...kitchen("s8", [4, 5, 6], 11 * 60 + 30, 17 * 60, `${prefix}h`),
  ];

  return {
    menu: DISHES.map((d) => ({ ...d })),
    ingredients: INGREDIENTS.map((i) => ({ ...i })),
    recipes: RECIPES,
    orders,
    nextOrderNo: orderNo + 1,
    tables,
    reservations: [
      res(1, "Hannah Pearce", 4, slotToday(45), "t5", "Birthday dinner"),
      res(2, "Nikolai Brandt", 6, slotToday(90), "t9"),
      res(3, "Olivia Grant", 2, slotToday(130), "t2", "Gluten free guest"),
      res(4, "Priya and Dev Malhotra", 2, evening(1, 19, 0), "t3", "Anniversary"),
      res(5, "Marchetti family", 8, evening(2, 18, 30), "t11"),
      res(6, "Eastside Design Studio", 10, evening(3, 19, 0), "t12", "Team dinner"),
    ],
    nextResNo: 2037,
    staff: STAFF,
    rosters: {
      [dayKey(monday)]: [...week("sw"), { id: "sw-clash", staffId: "s6", day: 5, start: 17 * 60, end: 23 * 60 }],
      [dayKey(weekStart(now, -1))]: week("sl"),
    },
    history,
    hourlyBase: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 180, 260, 150, 60, 40, 240, 520, 780, 720, 430, 190, 0],
    dishBase: {
      "d-sourdough": 310, "d-burrata": 240, "d-ribeye": 210, "d-prawns": 190, "d-ragu": 180, "d-lamb": 150, "d-potato": 220,
      "d-pinot": 200, "d-cake": 130, "d-risotto": 120, "d-barra": 100, "d-chicken": 110, "d-pork": 90, "d-pav": 95, "d-linguine": 85,
      "d-semillon": 120, "d-ale": 140, "d-martini": 90, "d-gnocchi": 80, "d-salad": 150,
    },
    target: 4200,
    mine: [],
    cart: [],
    idCounter: 100,
  };
}
