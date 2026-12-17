import { POPULARITY, vkey, seedProducts } from "./catalogue";
import { addDays, startOfDay } from "./analytics";
import { CARRIER, trackingNumberFor } from "./orders";
import { evaluatePromo, round2, shippingCost, variantPrice, variantSku } from "./pricing";
import type { Address, Order, OrderLine, OrderStatus, Product, Promo, Refund, ShippingMethod, TrackEvent, VantaState } from "./types";

const DAY = 86_400_000;
const HOUR = 3_600_000;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Olivia", "Noah", "Charlotte", "Oliver", "Amelia", "William", "Isla", "Jack", "Mia", "Henry", "Grace", "Leo", "Chloe", "Lucas", "Ruby", "Mason", "Sophie", "Ethan", "Matilda", "Archie", "Zara", "Harvey", "Ella", "Max", "Hannah", "Hugo", "Tahlia", "Kai", "Priya", "Daniel", "Mei", "Samuel", "Aisha", "Callum", "Freya", "Rohan", "Tess", "Jai", "Maya", "Lachlan"];
const LAST = ["Nguyen", "Smith", "Patel", "Williams", "Brown", "Wilson", "Taylor", "Chen", "Kelly", "Martin", "Anderson", "Thompson", "Walker", "Singh", "Harris", "Ryan", "Campbell", "Murray", "Stewart", "Hughes", "Fraser", "Gray", "Lee", "Khan", "Papadopoulos", "Rossi", "Ward", "Fitzgerald", "Mitchell", "Bennett"];
const PLACES: [string, string, string, number][] = [
  ["Surry Hills", "NSW", "2010", 6], ["Newtown", "NSW", "2042", 5], ["Bondi", "NSW", "2026", 4], ["Parramatta", "NSW", "2150", 4], ["Manly", "NSW", "2095", 3], ["Newcastle", "NSW", "2300", 3],
  ["Fitzroy", "VIC", "3065", 5], ["Richmond", "VIC", "3121", 5], ["St Kilda", "VIC", "3182", 4], ["Brunswick", "VIC", "3056", 4], ["Geelong", "VIC", "3220", 2],
  ["West End", "QLD", "4101", 4], ["New Farm", "QLD", "4005", 4], ["Paddington", "QLD", "4064", 3], ["Southport", "QLD", "4215", 3],
  ["Fremantle", "WA", "6160", 3], ["Subiaco", "WA", "6008", 3], ["Norwood", "SA", "5067", 3], ["Glenelg", "SA", "5045", 2],
  ["Braddon", "ACT", "2612", 2], ["Kingston", "ACT", "2604", 1], ["Sandy Bay", "TAS", "7005", 2], ["Fannie Bay", "NT", "0820", 1],
];
const STREETS = ["Crown St", "King St", "Bridge Rd", "Station St", "Park Ave", "Victoria St", "Oxford St", "Smith St", "Albert Rd", "Beach Rd"];
const REASONS = ["Not as expected", "Changed my mind", "Arrived damaged", "Wrong colour ordered", "Gift returned"];

export const SEED_PROMOS = (now: number): Promo[] => [
  { code: "VANTA10", type: "percent", value: 10, minSpend: 0, expiresAt: null, usageLimit: null, active: true, description: "10% off your order" },
  { code: "WELCOME15", type: "fixed", value: 15, minSpend: 150, expiresAt: null, usageLimit: null, active: true, description: "$15 off orders over $150" },
  { code: "FREESHIP", type: "freeship", value: 0, minSpend: 60, expiresAt: null, usageLimit: null, active: true, description: "Free standard shipping over $60" },
  { code: "SPRING20", type: "percent", value: 20, minSpend: 100, expiresAt: addDays(startOfDay(now), -21), usageLimit: null, active: true, description: "Spring sale, 20% off over $100 (ended)" },
  { code: "VIP25", type: "percent", value: 25, minSpend: 200, expiresAt: null, usageLimit: 1, active: true, description: "Members preview, 25% off over $200" },
  { code: "BOXING", type: "percent", value: 15, minSpend: 0, expiresAt: null, usageLimit: null, active: false, description: "Paused until December" },
];

function weighted<T>(r: () => number, items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [item, w] of items) { x -= w; if (x <= 0) return item; }
  return items[items.length - 1][0];
}

interface Person { name: string; email: string; place: [string, string, string, number]; line1: string }

export function seedState(now: number): VantaState {
  const r = rng(20261217);
  const products = seedProducts(now);
  const promos = SEED_PROMOS(now);
  const today = startOfDay(now);

  const people: Person[] = Array.from({ length: 150 }, (_, i) => {
    const first = FIRST[Math.floor(r() * FIRST.length)];
    const last = LAST[Math.floor(r() * LAST.length)];
    return {
      name: `${first} ${last}`, email: `${first}.${last}${i}`.toLowerCase().replace(/[^a-z0-9.]/g, "") + "@example.com",
      place: weighted(r, PLACES.map((p) => [p, p[3]] as [typeof p, number])), line1: `${Math.floor(r() * 180) + 1} ${STREETS[Math.floor(r() * STREETS.length)]}`,
    };
  });
  const popular = products.map((p) => [p, POPULARITY[p.id] ?? 3] as [Product, number]);

  interface Draft { t: number; order: Omit<Order, "id" | "number"> }
  const drafts: Draft[] = [];
  const weekday = [0.9, 0.95, 1, 1, 1.1, 1.25, 1.05];

  for (let d = 180; d >= 0; d--) {
    const day = addDays(today, -d);
    const base = (3 + (2.4 * (180 - d)) / 180) * weekday[new Date(day).getDay()] * (0.7 + r() * 0.6);
    const count = d === 0 ? Math.round(base * 0.45) : Math.round(base);
    for (let k = 0; k < count; k++) {
      const hour = weighted(r, [[9, 2], [11, 3], [13, 3], [15, 3], [19, 5], [21, 4]] as [number, number][]);
      const t = d === 0 ? day + r() * Math.max(HOUR, now - day - HOUR) : day + (hour + r()) * HOUR;
      if (t > now) continue;
      const person = r() < 0.32 && drafts.length > 20 ? people[Math.floor(r() * 25)] : people[Math.floor(r() * people.length)];
      const lineCount = weighted(r, [[1, 72], [2, 22], [3, 6]] as [number, number][]);
      const lines: OrderLine[] = [];
      for (let n = 0; n < lineCount; n++) {
        const p = weighted(r, popular.filter(([x]) => x.createdAt <= t));
        const c = p.colourways[Math.floor(r() * p.colourways.length)];
        const o = p.options[Math.min(p.options.length - 1, Math.floor(r() * r() * p.options.length * 1.4))];
        const existing = lines.find((l) => l.productId === p.id && l.colourId === c.id && l.optionId === o.id);
        if (existing) { existing.qty += 1; continue; }
        lines.push({ productId: p.id, name: p.name, colourId: c.id, optionId: o.id, variantLabel: [c.name, o.label !== "Standard" ? o.label : ""].filter(Boolean).join(" / "), sku: variantSku(p, c.id, o.id), unitPrice: variantPrice(p, o.id), qty: r() < 0.9 ? 1 : 2, refundedQty: 0 });
      }
      const subtotal = round2(lines.reduce((s, l) => s + l.unitPrice * l.qty, 0));
      let promoCode: string | null = null;
      let discount = 0;
      let freeShip = false;
      if (r() < 0.24) {
        const code = weighted(r, [["VANTA10", 50], ["WELCOME15", 14], ["FREESHIP", 14], ["SPRING20", t < promos[3].expiresAt! ? 16 : 0], ["VIP25", subtotal >= 200 ? 2 : 0]] as [string, number][]);
        const res = evaluatePromo(promos, [], code, subtotal, t);
        if (res.ok) { promoCode = code; discount = res.discount; freeShip = res.freeShipping; }
      }
      const method: ShippingMethod = r() < 0.14 ? "express" : "standard";
      const shipping = shippingCost(method, round2(subtotal - discount), freeShip);
      const total = round2(subtotal - discount + shipping);
      const address: Address = { ...(d < 14 ? { line1: person.line1 } : {}), suburb: person.place[0], state: person.place[1], postcode: person.place[2] };
      drafts.push({ t, order: {
        placedAt: t, email: person.email, name: person.name, address, lines, subtotal, discount, shipping, total, promoCode, method,
        status: "placed", refunds: [], refundedTotal: 0, tracking: null, events: [], notes: [], cardLast4: "4242",
      } });
    }
  }

  drafts.sort((a, b) => a.t - b.t);
  let vipUsed = 0;
  const orders: Order[] = drafts.map((dr, i) => {
    const number = 10240 + i;
    const o = { ...dr.order, id: `VO-${number}`, number } as Order;
    if (o.promoCode === "VIP25") { vipUsed += 1; if (vipUsed > 1) { o.promoCode = null; o.total = round2(o.total + o.discount); o.discount = 0; } }
    const age = (now - o.placedAt) / DAY;
    const dice = r();
    let target: OrderStatus;
    if (age > 9) target = dice < 0.04 ? "cancelled" : "delivered";
    else if (age > 5) target = dice < 0.9 ? "delivered" : "shipped";
    else if (age > 2) target = dice < 0.15 ? "delivered" : dice < 0.75 ? "shipped" : "packed";
    else if (age > 1) target = dice < 0.5 ? "shipped" : dice < 0.8 ? "packed" : "placed";
    else target = dice < 0.55 ? "placed" : "packed";

    const events: TrackEvent[] = [{ at: o.placedAt, stage: "placed", text: "Order placed. Payment received." }];
    if (target === "cancelled") {
      events.push({ at: o.placedAt + 3 * HOUR, stage: "cancelled", text: "Order cancelled. Payment returned to the customer." });
      return { ...o, status: "cancelled", events };
    }
    const packedAt = o.placedAt + (2 + r() * 14) * HOUR;
    const shippedAt = packedAt + (4 + r() * 14) * HOUR;
    const deliveredAt = shippedAt + (1.2 + r() * 2.5) * DAY;
    let status: OrderStatus = "placed";
    let tracking: Order["tracking"] = null;
    if (target !== "placed" && packedAt <= now) { status = "packed"; events.push({ at: packedAt, stage: "packed", text: "Packed and labelled", place: "VANTA fulfilment, Alexandria NSW" }); }
    if ((target === "shipped" || target === "delivered") && shippedAt <= now) {
      status = "shipped";
      tracking = { carrier: CARRIER, number: trackingNumberFor(o) };
      events.push({ at: shippedAt, stage: "shipped", text: `Collected by ${CARRIER}. Tracking ${tracking.number}`, place: "Alexandria NSW" });
      events.push({ at: shippedAt + 9 * HOUR, stage: "transit", text: "Arrived at the sorting hub", place: "Eastern Creek NSW" });
    }
    if (target === "delivered" && deliveredAt <= now) {
      status = "delivered";
      events.push({ at: deliveredAt - HOUR, stage: "transit", text: "Out for delivery", place: o.address.suburb });
      events.push({ at: deliveredAt, stage: "delivered", text: "Delivered. Left with the customer", place: `${o.address.suburb} ${o.address.state}` });
    }
    const out: Order = { ...o, status, tracking, events };
    if (status === "delivered" && r() < 0.055) {
      const at = deliveredAt + (1 + r() * 4) * DAY;
      if (at <= now) {
        const ratio = out.subtotal > 0 ? out.discount / out.subtotal : 0;
        const full = r() < 0.4;
        const idx = Math.floor(r() * out.lines.length);
        const line = out.lines[idx];
        const amount = full ? out.total : round2(line.unitPrice * (1 - ratio));
        const refund: Refund = { id: `rf-${number}`, at, amount, reason: REASONS[Math.floor(r() * REASONS.length)], restock: r() < 0.5, kind: full ? "full" : "partial", lines: full ? out.lines.map((l, index) => ({ index, qty: l.qty })) : [{ index: idx, qty: 1 }] };
        out.lines = out.lines.map((l, index) => (full ? { ...l, refundedQty: l.qty } : index === idx ? { ...l, refundedQty: 1 } : l));
        out.refunds = [refund];
        out.refundedTotal = amount;
        out.events = [...out.events, { at, stage: "delivered", text: `${full ? "Full" : "Partial"} refund of $${amount.toFixed(2)} issued (${refund.reason})` }];
      }
    }
    return out;
  });

  const used = orders.filter((o) => o.promoCode === "VIP25").length;
  const finalPromos = promos.map((p) => (p.code === "VIP25" ? { ...p, usageLimit: Math.max(1, used) } : p));

  const perDay = new Map<number, number>();
  for (const o of orders) perDay.set(startOfDay(o.placedAt), (perDay.get(startOfDay(o.placedAt)) ?? 0) + 1);
  const traffic = Array.from({ length: 182 }, (_, i) => {
    const ts = addDays(today, -181 + i);
    const n = perDay.get(ts) ?? 0;
    return { ts, sessions: Math.max(40, Math.round(n / (0.022 + r() * 0.014))) };
  });

  const recent = [...orders].slice(-3);
  return {
    products, orders, promos: finalPromos, traffic,
    notices: recent.map((o, i) => ({ id: `n-seed-${i}`, at: o.placedAt, kind: "order" as const, read: true, text: `New order ${o.id}: $${o.total.toFixed(2)}.` })).reverse(),
    stockLog: [], cart: [], wishlist: [], promoCode: null, sessionOrderIds: [], highlightOrderId: null,
    nextOrderNo: 10240 + orders.length, seq: 1000,
  };
}

export const variantKeyOf = vkey;
