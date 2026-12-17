import { CATEGORY_LABEL } from "./catalogue";
import { productStock, round2, stockState } from "./pricing";
import type { Analytics, CustomerRow, DayPoint, Insight, Kpi, Order, Product, VantaState } from "./types";

export const startOfDay = (ts: number) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const addDays = (ts: number, n: number) => { const d = new Date(ts); d.setDate(d.getDate() + n); return d.getTime(); };
const live = (o: Order) => o.status !== "cancelled";
const money = (n: number) => `$${Math.round(n).toLocaleString("en-AU")}`;

function seriesFor(state: VantaState, firstDay: number, length: number): DayPoint[] {
  const days: DayPoint[] = [];
  const index = new Map<number, number>();
  const gross: number[] = [];
  for (let i = 0; i < length; i++) {
    const ts = addDays(firstDay, i);
    index.set(ts, i);
    days.push({ ts, revenue: 0, orders: 0, aov: 0, sessions: 0 });
    gross.push(0);
  }
  for (const o of state.orders) {
    if (!live(o)) continue;
    const at = index.get(startOfDay(o.placedAt));
    if (at !== undefined) { days[at].revenue += o.total; days[at].orders += 1; gross[at] += o.total; }
    for (const r of o.refunds) {
      const rt = index.get(startOfDay(r.at));
      if (rt !== undefined) days[rt].revenue -= r.amount;
    }
  }
  for (const t of state.traffic) { const at = index.get(t.ts); if (at !== undefined) days[at].sessions = t.sessions; }
  return days.map((d, i) => ({ ...d, revenue: round2(d.revenue), aov: d.orders ? round2(gross[i] / d.orders) : 0 }));
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const kpi = (value: number, previous: number): Kpi => ({ value, previous, delta: previous > 0 ? ((value - previous) / previous) * 100 : null });

function periodTotals(state: VantaState, from: number, to: number) {
  let gross = 0, orders = 0, units = 0, refunds = 0;
  for (const o of state.orders) {
    if (!live(o)) continue;
    if (o.placedAt >= from && o.placedAt < to) { gross += o.total; orders += 1; units += sum(o.lines.map((l) => l.qty - l.refundedQty)); }
    for (const r of o.refunds) if (r.at >= from && r.at < to) refunds += r.amount;
  }
  return { gross, orders, units, refunds };
}

export function analytics(state: VantaState, range: number, now: number): Analytics {
  const today = startOfDay(now);
  const firstDay = addDays(today, -(range - 1));
  const prevFirst = addDays(firstDay, -range);
  const days = seriesFor(state, firstDay, range);
  const previous = seriesFor(state, prevFirst, range);
  const end = addDays(today, 1);
  const cur = periodTotals(state, firstDay, end);
  const prev = periodTotals(state, prevFirst, firstDay);
  const sessions = sum(days.map((d) => d.sessions));
  const prevSessions = sum(previous.map((d) => d.sessions));
  const conv = (orders: number, s: number) => (s > 0 ? (orders / s) * 100 : 0);

  const byCategory = new Map<string, number>();
  const byProduct = new Map<string, { value: number; units: number }>();
  const byState = new Map<string, { value: number; orders: number }>();
  for (const o of state.orders) {
    if (!live(o) || o.placedAt < firstDay || o.placedAt >= end) continue;
    const ratio = o.subtotal > 0 ? o.discount / o.subtotal : 0;
    for (const l of o.lines) {
      const p = state.products.find((x) => x.id === l.productId);
      const net = l.unitPrice * (l.qty - l.refundedQty) * (1 - ratio);
      const label = p ? CATEGORY_LABEL[p.category] : "Other";
      byCategory.set(label, (byCategory.get(label) ?? 0) + net);
      const cell = byProduct.get(l.productId) ?? { value: 0, units: 0 };
      byProduct.set(l.productId, { value: cell.value + net, units: cell.units + l.qty - l.refundedQty });
    }
    const st = byState.get(o.address.state) ?? { value: 0, orders: 0 };
    byState.set(o.address.state, { value: st.value + (o.total - o.refundedTotal), orders: st.orders + 1 });
  }
  const rank = <T extends { value: number }>(xs: T[]) => xs.sort((a, b) => b.value - a.value);
  return {
    days, previous,
    kpis: {
      revenue: kpi(sum(days.map((d) => d.revenue)), sum(previous.map((d) => d.revenue))),
      orders: kpi(cur.orders, prev.orders),
      aov: kpi(cur.orders ? cur.gross / cur.orders : 0, prev.orders ? prev.gross / prev.orders : 0),
      conversion: kpi(conv(cur.orders, sessions), conv(prev.orders, prevSessions)),
      units: kpi(cur.units, prev.units),
      refundRate: kpi(cur.gross ? (cur.refunds / cur.gross) * 100 : 0, prev.gross ? (prev.refunds / prev.gross) * 100 : 0),
    },
    byCategory: rank([...byCategory].map(([label, value]) => ({ label, value: round2(value) }))),
    topProducts: rank([...byProduct].map(([id, v]) => ({ id, label: state.products.find((p) => p.id === id)?.name ?? "Removed product", value: round2(v.value), units: v.units }))).slice(0, 6),
    byState: rank([...byState].map(([label, v]) => ({ label, value: round2(v.value), orders: v.orders }))),
  };
}

/* ---- customers -------------------------------------------------------------------------------- */

export function customerRows(state: VantaState): CustomerRow[] {
  const map = new Map<string, CustomerRow>();
  for (const o of state.orders) {
    if (!live(o)) continue;
    const row = map.get(o.email) ?? { email: o.email, name: o.name, suburb: o.address.suburb, state: o.address.state, orders: 0, ltv: 0, lastAt: 0, segment: "New" as const };
    row.orders += 1;
    row.ltv = round2(row.ltv + o.total - o.refundedTotal);
    if (o.placedAt >= row.lastAt) { row.lastAt = o.placedAt; row.name = o.name; row.suburb = o.address.suburb; row.state = o.address.state; }
    map.set(o.email, row);
  }
  return [...map.values()].map((r): CustomerRow => ({ ...r, segment: r.ltv >= 1200 || r.orders >= 4 ? "VIP" : r.orders >= 2 ? "Returning" : "New" })).sort((a, b) => b.ltv - a.ltv);
}

/* ---- inventory and insights ------------------------------------------------------------------- */

export const inventoryAlerts = (products: Product[]) => products.filter((p) => p.status === "active" && stockState(p) !== "ok").sort((a, b) => productStock(a) - productStock(b));

export function unitsPerDay(state: VantaState, now: number, days = 14): Record<string, number> {
  const from = addDays(startOfDay(now), -(days - 1));
  const out: Record<string, number> = {};
  for (const o of state.orders) {
    if (!live(o) || o.placedAt < from) continue;
    for (const l of o.lines) out[l.productId] = (out[l.productId] ?? 0) + l.qty / days;
  }
  return out;
}

export function insights(state: VantaState, now: number): Insight[] {
  const out: Insight[] = [];
  const today = startOfDay(now);
  const velocity = unitsPerDay(state, now, 14);

  for (const p of state.products) {
    if (p.status !== "active") continue;
    const stock = productStock(p);
    if (stock <= 0) {
      out.push({ id: `oos-${p.id}`, tone: "warn", rank: 100, headline: `${p.name} is out of stock`, detail: "Customers cannot buy it until you receive stock. Open Inventory to receive a delivery." });
      continue;
    }
    const v = velocity[p.id] ?? 0;
    if (v <= 0) continue;
    const daysLeft = stock / v;
    if (daysLeft <= 10) {
      const n = Math.max(1, Math.round(daysLeft));
      out.push({ id: `runout-${p.id}`, tone: "warn", rank: 90 - daysLeft, headline: `${p.name} is ${n} day${n === 1 ? "" : "s"} from stock-out at the current rate`, detail: `${stock} unit${stock === 1 ? "" : "s"} left, selling about ${v.toFixed(1)} a day over the last 14 days. Its reorder point is ${p.reorderPoint}.` });
    }
  }

  const since30 = addDays(today, -29);
  const recent = state.orders.filter((o) => live(o) && o.placedAt >= since30);
  if (recent.length >= 10) {
    const codes = state.promos.map((p) => ({ code: p.code, n: recent.filter((o) => o.promoCode === p.code).length })).sort((a, b) => b.n - a.n);
    const top = codes[0];
    const share = top ? (top.n / recent.length) * 100 : 0;
    if (top && share >= 8) {
      const saved = sum(recent.filter((o) => o.promoCode === top.code).map((o) => o.discount));
      out.push({ id: "promo-share", tone: "info", rank: 55, headline: `Promo ${top.code} drives ${Math.round(share)}% of orders`, detail: `${top.n} of the last ${recent.length} orders used it, giving away ${money(saved)} in discounts. Check the margin before extending it.` });
    }
    const nudge = recent.filter((o) => { const net = o.subtotal - o.discount; return net >= 100 && net < 150; });
    if (nudge.length / recent.length >= 0.12) {
      out.push({ id: "free-ship-nudge", tone: "info", rank: 40, headline: `${Math.round((nudge.length / recent.length) * 100)}% of orders finish within $50 of free shipping`, detail: "A prompt in the cart such as \"add $20 for free shipping\" would nudge those baskets over the $150 line." });
    }
  }

  const win = (from: number, to: number) => {
    const m = new Map<string, number>();
    for (const o of state.orders) {
      if (!live(o) || o.placedAt < from || o.placedAt >= to) continue;
      for (const l of o.lines) {
        const p = state.products.find((x) => x.id === l.productId);
        if (p) m.set(CATEGORY_LABEL[p.category], (m.get(CATEGORY_LABEL[p.category]) ?? 0) + l.unitPrice * l.qty);
      }
    }
    return m;
  };
  const end = addDays(today, 1);
  const a = win(addDays(today, -13), end);
  const b = win(addDays(today, -27), addDays(today, -13));
  const moves = [...a].filter(([k]) => (b.get(k) ?? 0) > 500).map(([k, v]) => ({ k, change: ((v - (b.get(k) ?? 0)) / (b.get(k) ?? 1)) * 100 })).sort((x, y) => y.change - x.change);
  if (moves[0] && moves[0].change >= 10) out.push({ id: "rising", tone: "good", rank: 50, headline: `${moves[0].k} sales are up ${Math.round(moves[0].change)}% on the previous fortnight`, detail: "Consider featuring it on the home page while the momentum holds." });
  const last = moves[moves.length - 1];
  if (last && last.change <= -15) out.push({ id: "falling", tone: "warn", rank: 52, headline: `${last.k} sales are down ${Math.round(-last.change)}% on the previous fortnight`, detail: "Check stock, pricing and whether a promotion has ended." });

  const dayRevenue = new Map<number, number>();
  const dayCount = new Map<number, number>();
  for (let i = 0; i < 56; i++) { const ts = addDays(today, -i); const wd = new Date(ts).getDay(); dayCount.set(wd, (dayCount.get(wd) ?? 0) + 1); }
  for (const o of state.orders) {
    if (!live(o) || o.placedAt < addDays(today, -55)) continue;
    const wd = new Date(o.placedAt).getDay();
    dayRevenue.set(wd, (dayRevenue.get(wd) ?? 0) + o.total);
  }
  const best = [...dayRevenue].map(([wd, v]) => ({ wd, avg: v / (dayCount.get(wd) ?? 1) })).sort((x, y) => y.avg - x.avg)[0];
  if (best) out.push({ id: "best-day", tone: "info", rank: 20, headline: `${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][best.wd]} is your strongest trading day`, detail: `It averages ${money(best.avg)} over the last eight weeks. Schedule launches and emails for the evening before.` });

  const backlog = state.orders.filter((o) => (o.status === "placed" || o.status === "packed") && now - o.placedAt > 24 * 3_600_000);
  if (backlog.length) out.push({ id: "backlog", tone: "warn", rank: 70, headline: `${backlog.length} order${backlog.length === 1 ? " has" : "s have"} waited more than 24 hours to ship`, detail: "Open Orders and move them to Packed and Shipped so customers see tracking." });

  const todayOrders = state.orders.filter((o) => live(o) && o.placedAt >= today);
  const todayRev = sum(todayOrders.map((o) => o.total));
  const past = seriesFor(state, addDays(today, -14), 14);
  const avg = sum(past.map((d) => d.revenue)) / 14;
  out.push({ id: "today", tone: todayRev >= avg ? "good" : "info", rank: todayOrders.length ? 60 : 10, headline: `Today: ${todayOrders.length} order${todayOrders.length === 1 ? "" : "s"}, ${money(todayRev)} so far`, detail: `The daily average over the last 14 days is ${money(avg)}.` });

  const refunded = new Map<string, { sold: number; back: number }>();
  for (const o of state.orders) {
    if (!live(o) || o.placedAt < addDays(today, -89)) continue;
    for (const l of o.lines) { const c = refunded.get(l.productId) ?? { sold: 0, back: 0 }; refunded.set(l.productId, { sold: c.sold + l.qty, back: c.back + l.refundedQty }); }
  }
  const worst = [...refunded].map(([id, v]) => ({ id, ...v, rate: v.sold ? v.back / v.sold : 0 })).filter((r) => r.back >= 3 && r.rate >= 0.08).sort((x, y) => y.rate - x.rate)[0];
  if (worst) out.push({ id: "refund-watch", tone: "warn", rank: 58, headline: `${state.products.find((p) => p.id === worst.id)?.name ?? "A product"} has a ${Math.round(worst.rate * 100)}% refund rate`, detail: `${worst.back} of ${worst.sold} units were refunded in the last 90 days. Read the refund reasons before reordering.` });

  return out.sort((x, y) => y.rank - x.rank);
}
