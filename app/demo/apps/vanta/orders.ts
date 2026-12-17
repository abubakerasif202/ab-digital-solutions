import { PALETTE, spreadStock, vkey } from "./catalogue";
import { isDeclinedCard, priceCart, round2, validateCheckout } from "./pricing";
import type {
  ArtForm, Category, CheckoutDetails, Notice, Order, OrderLine, OrderStatus, Product, Promo, ShippingMethod, StockLog, VantaState,
} from "./types";

export const CARRIER = "Harbourline Couriers";
const productTotal = (p: Product) => Object.values(p.stock).reduce((a, b) => a + b, 0);

function nextId(state: VantaState, prefix: string): [string, VantaState] {
  const seq = state.seq + 1;
  return [`${prefix}-${seq}`, { ...state, seq }];
}

/** Low and out-of-stock notices for a product whose units on hand moved from `before` to `after`. */
export function stockNotices(product: Product, before: number, after: number, now: number, startSeq: number): Notice[] {
  if (after >= before) return [];
  if (after <= 0 && before > 0) {
    return [{ id: `n-${startSeq}`, at: now, kind: "out-of-stock", productId: product.id, read: false, text: `${product.name} is out of stock.` }];
  }
  if (after <= product.reorderPoint && before > product.reorderPoint) {
    return [{ id: `n-${startSeq}`, at: now, kind: "low-stock", productId: product.id, read: false, text: `${product.name} is down to ${after} unit${after === 1 ? "" : "s"}, at or below its reorder point of ${product.reorderPoint}.` }];
  }
  return [];
}

export type PlaceResult =
  | { ok: true; state: VantaState; order: Order }
  | { ok: false; error: "empty" | "invalid" | "stock" | "promo" | "declined"; message: string; issues?: string[]; fields?: Record<string, string> };

/**
 * Turn the cart into an order. Everything happens or nothing does: if validation, stock, the promo or the
 * card fails, the original state is untouched.
 */
export function placeOrder(state: VantaState, details: CheckoutDetails, method: ShippingMethod, now: number): PlaceResult {
  if (!state.cart.length) return { ok: false, error: "empty", message: "Your cart is empty." };
  const fields = validateCheckout(details, now);
  if (Object.keys(fields).length) return { ok: false, error: "invalid", message: "Check the highlighted fields.", fields };
  const pricing = priceCart(state, state.cart, state.promoCode, method, now);
  if (pricing.issues.length) return { ok: false, error: "stock", message: "Some items changed while you were checking out.", issues: pricing.issues };
  if (state.promoCode && pricing.promoError) return { ok: false, error: "promo", message: pricing.promoError };
  if (isDeclinedCard(details.cardNumber)) return { ok: false, error: "declined", message: "Your card was declined. Try a different card (demo only: use 4242 4242 4242 4242)." };

  let next: VantaState = state;
  const products = state.products.map((p) => ({ ...p, stock: { ...p.stock } }));
  const logs: StockLog[] = [];
  const notices: Notice[] = [];
  const number = state.nextOrderNo;
  const orderId = `VO-${number}`;
  let seq = state.seq;

  const lines: OrderLine[] = pricing.lines.map((l) => ({
    productId: l.productId, name: l.name, colourId: l.colourId, optionId: l.optionId,
    variantLabel: [l.colourName, l.optionLabel].filter((x) => x && x !== "Standard").join(" / ") || l.colourName,
    sku: l.sku, unitPrice: l.unitPrice, qty: l.qty, refundedQty: 0,
  }));

  for (const l of pricing.lines) {
    const p = products.find((x) => x.id === l.productId);
    if (!p) continue;
    const before = productTotal(p);
    p.stock[l.key] = (p.stock[l.key] ?? 0) - l.qty;
    seq += 1;
    logs.push({ id: `sl-${seq}`, at: now, productId: p.id, variantKey: l.key, delta: -l.qty, reason: `Sold on ${orderId}`, after: p.stock[l.key] });
    seq += 1;
    notices.push(...stockNotices(p, before, productTotal(p), now, seq));
  }
  seq += 1;
  notices.push({ id: `n-${seq}`, at: now, kind: "order", read: false, text: `New order ${orderId}: ${pricing.itemCount} item${pricing.itemCount === 1 ? "" : "s"}, ${money(pricing.total)}.` });

  const order: Order = {
    id: orderId, number, placedAt: now, email: details.email.trim().toLowerCase(), name: details.name.trim(), phone: details.phone.trim(),
    address: { line1: details.line1.trim(), suburb: details.suburb.trim(), state: details.state, postcode: details.postcode },
    lines, subtotal: pricing.subtotal, discount: pricing.discount, shipping: pricing.shipping, total: pricing.total,
    promoCode: pricing.promo ? pricing.promo.code : null, method, status: "placed", refunds: [], refundedTotal: 0, tracking: null,
    events: [{ at: now, stage: "placed", text: "Order placed. Payment received." }], notes: [],
    cardLast4: details.cardNumber.replace(/\s+/g, "").slice(-4),
  };

  next = {
    ...state, products, seq,
    orders: [...state.orders, order],
    stockLog: [...logs, ...state.stockLog].slice(0, 400),
    notices: [...notices, ...state.notices].slice(0, 60),
    cart: [], promoCode: null, nextOrderNo: number + 1,
    sessionOrderIds: [orderId, ...state.sessionOrderIds], highlightOrderId: orderId,
    traffic: state.traffic,
  };
  return { ok: true, state: next, order };
}

const money = (n: number) => `$${n.toFixed(2)}`;

/* ---- fulfilment ------------------------------------------------------------------------------- */

export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = { placed: "packed", packed: "shipped", shipped: "delivered" };
export const trackingNumberFor = (order: Pick<Order, "number">) => `HL${String(order.number * 7919).padStart(9, "0").slice(-9)}`;

const replaceOrder = (state: VantaState, order: Order): VantaState => ({ ...state, orders: state.orders.map((o) => (o.id === order.id ? order : o)) });

export type OrderResult = { ok: true; state: VantaState } | { ok: false; message: string };

export function advanceOrder(state: VantaState, orderId: string, now: number, trackingNumber?: string): OrderResult {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, message: "Order not found." };
  const to = NEXT_STATUS[order.status];
  if (!to) return { ok: false, message: `A ${order.status} order cannot be advanced.` };
  const events = [...order.events];
  let tracking = order.tracking;
  if (to === "packed") events.push({ at: now, stage: "packed", text: "Packed and labelled", place: "VANTA fulfilment, Alexandria NSW" });
  if (to === "shipped") {
    const number = (trackingNumber ?? "").trim().toUpperCase() || trackingNumberFor(order);
    if (!/^[A-Z0-9]{6,20}$/.test(number)) return { ok: false, message: "Tracking numbers use 6 to 20 letters and digits." };
    tracking = { carrier: CARRIER, number };
    events.push({ at: now, stage: "shipped", text: `Collected by ${CARRIER}. Tracking ${number}`, place: "Alexandria NSW" });
  }
  if (to === "delivered") {
    events.push({ at: now - 20 * 60_000, stage: "transit", text: "Out for delivery", place: order.address.suburb });
    events.push({ at: now, stage: "delivered", text: "Delivered. Left with the customer", place: `${order.address.suburb} ${order.address.state}` });
  }
  return { ok: true, state: replaceOrder(state, { ...order, status: to, tracking, events }) };
}

export function cancelOrder(state: VantaState, orderId: string, now: number): OrderResult {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, message: "Order not found." };
  if (order.status !== "placed" && order.status !== "packed") return { ok: false, message: "Only orders that have not shipped can be cancelled." };
  if (order.refundedTotal > 0) return { ok: false, message: "This order already has a refund." };
  const restocked = restock(state, order.lines.map((l, index) => ({ index, qty: l.qty - l.refundedQty })), order, `Cancelled ${order.id}`, now);
  const cancelled: Order = { ...order, status: "cancelled", events: [...order.events, { at: now, stage: "cancelled", text: "Order cancelled. Payment returned to the customer." }] };
  return { ok: true, state: replaceOrder(restocked, cancelled) };
}

export function addOrderNote(state: VantaState, orderId: string, text: string): OrderResult {
  const note = text.trim();
  if (!note) return { ok: false, message: "Write a note first." };
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, message: "Order not found." };
  return { ok: true, state: replaceOrder(state, { ...order, notes: [...order.notes, note] }) };
}

/* ---- refunds ---------------------------------------------------------------------------------- */

function restock(state: VantaState, lines: { index: number; qty: number }[], order: Order, reason: string, now: number): VantaState {
  let seq = state.seq;
  const logs: StockLog[] = [];
  const products = state.products.map((p) => ({ ...p, stock: { ...p.stock } }));
  for (const { index, qty } of lines) {
    const line = order.lines[index];
    const p = products.find((x) => x.id === line?.productId);
    if (!line || !p || qty <= 0) continue;
    const key = vkey(line.colourId, line.optionId);
    p.stock[key] = (p.stock[key] ?? 0) + qty;
    seq += 1;
    logs.push({ id: `sl-${seq}`, at: now, productId: p.id, variantKey: key, delta: qty, reason, after: p.stock[key] });
  }
  return { ...state, products, seq, stockLog: [...logs, ...state.stockLog].slice(0, 400) };
}

export interface RefundInput { orderId: string; mode: "full" | "partial"; lines: { index: number; qty: number }[]; reason: string; restock: boolean }

export function refundOrder(state: VantaState, input: RefundInput, now: number): OrderResult {
  const order = state.orders.find((o) => o.id === input.orderId);
  if (!order) return { ok: false, message: "Order not found." };
  if (order.status === "cancelled") return { ok: false, message: "A cancelled order has nothing left to refund." };
  const remainingTotal = round2(order.total - order.refundedTotal);
  if (remainingTotal <= 0) return { ok: false, message: "This order is already fully refunded." };
  if (!input.reason.trim()) return { ok: false, message: "Choose a reason for the refund." };

  const ratio = order.subtotal > 0 ? order.discount / order.subtotal : 0;
  const picked = input.mode === "full"
    ? order.lines.map((l, index) => ({ index, qty: l.qty - l.refundedQty })).filter((l) => l.qty > 0)
    : input.lines.filter((l) => l.qty > 0);
  if (!picked.length) return { ok: false, message: "Choose at least one item to refund." };
  for (const { index, qty } of picked) {
    const line = order.lines[index];
    if (!line || qty > line.qty - line.refundedQty) return { ok: false, message: "You cannot refund more units than were bought." };
  }
  const goods = round2(picked.reduce((s, { index, qty }) => s + order.lines[index].unitPrice * qty * (1 - ratio), 0));
  const amount = input.mode === "full" ? remainingTotal : Math.min(goods, remainingTotal);
  if (amount <= 0) return { ok: false, message: "There is nothing to refund." };

  const [id, withSeq] = nextId(state, "rf");
  const refund = { id, at: now, amount, reason: input.reason.trim(), restock: input.restock, kind: input.mode, lines: picked };
  const lines = order.lines.map((l, index) => {
    const hit = picked.find((p) => p.index === index);
    return hit ? { ...l, refundedQty: l.refundedQty + hit.qty } : l;
  });
  const updated: Order = {
    ...order, lines, refunds: [...order.refunds, refund], refundedTotal: round2(order.refundedTotal + amount),
    events: [...order.events, { at: now, stage: order.status, text: `${input.mode === "full" ? "Full" : "Partial"} refund of ${money(amount)} issued (${refund.reason})` }],
  };
  let next = replaceOrder(withSeq, updated);
  if (input.restock) next = restock(next, picked, order, `Refund restock ${order.id}`, now);
  const seq = next.seq + 1;
  next = {
    ...next, seq,
    notices: [{ id: `n-${seq}`, at: now, kind: "refund" as const, read: false, text: `Refund of ${money(amount)} issued on ${order.id}.` }, ...next.notices].slice(0, 60),
  };
  return { ok: true, state: next };
}

/* ---- inventory -------------------------------------------------------------------------------- */

export function adjustStock(state: VantaState, productId: string, variantKey: string, delta: number, reason: string, now: number): OrderResult {
  const product = state.products.find((p) => p.id === productId);
  if (!product || !(variantKey in product.stock)) return { ok: false, message: "That variant does not exist." };
  if (!Number.isInteger(delta) || delta === 0) return { ok: false, message: "Enter a whole number other than zero." };
  if (!reason.trim()) return { ok: false, message: "Give a reason so the stock log makes sense." };
  const before = product.stock[variantKey];
  const after = Math.max(0, before + delta);
  const beforeTotal = productTotal(product);
  const stock = { ...product.stock, [variantKey]: after };
  const updated = { ...product, stock };
  const seq = state.seq + 2;
  return {
    ok: true,
    state: {
      ...state, seq,
      products: state.products.map((p) => (p.id === productId ? updated : p)),
      stockLog: [{ id: `sl-${seq - 1}`, at: now, productId, variantKey, delta: after - before, reason: reason.trim(), after }, ...state.stockLog].slice(0, 400),
      notices: [...stockNotices(updated, beforeTotal, productTotal(updated), now, seq), ...state.notices].slice(0, 60),
    },
  };
}

/* ---- products --------------------------------------------------------------------------------- */

/** Keep the stock map in step with the colourways and options a product currently offers. */
export function normaliseStock(p: Product): Product {
  const stock: Record<string, number> = {};
  for (const c of p.colourways) for (const o of p.options) stock[vkey(c.id, o.id)] = p.stock[vkey(c.id, o.id)] ?? 0;
  return { ...p, stock };
}

export type ProductDraft = { name: string; category: Category; form: ArtForm; price: number; units: number; colours: string[] };

export function validateProductFields(name: string, price: number): string | null {
  if (name.trim().length < 2) return "Give the product a name.";
  if (!Number.isFinite(price) || price <= 0 || price > 10000) return "Enter a price between $1 and $10,000.";
  return null;
}

export function createProduct(state: VantaState, d: ProductDraft, now: number): { ok: true; state: VantaState; product: Product } | { ok: false; message: string } {
  const problem = validateProductFields(d.name, d.price);
  if (problem) return { ok: false, message: problem };
  const colourways = PALETTE.filter((c) => d.colours.includes(c.id));
  if (!colourways.length) return { ok: false, message: "Pick at least one colourway." };
  const options = [{ id: "std", label: "Standard", delta: 0 }];
  const seq = state.seq + 1;
  const product: Product = {
    id: `p-${seq}`, name: d.name.trim(), tagline: "New from the studio", blurb: `${d.name.trim()} is a new object from the VANTA studio.`, category: d.category, form: d.form,
    basePrice: round2(d.price), compareAt: null, sku: d.name.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase().padEnd(3, "X"),
    colourways, variationLabel: "Edition", options, specs: [["Made", "Designed in Sydney"]], status: "active", featured: false,
    createdAt: now, reorderPoint: 5, stock: spreadStock(colourways, options, Math.max(0, Math.round(d.units))),
  };
  return { ok: true, state: { ...state, seq, products: [product, ...state.products] }, product };
}

export function saveProduct(state: VantaState, p: Product): OrderResult {
  const problem = validateProductFields(p.name, p.basePrice);
  if (problem) return { ok: false, message: problem };
  if (!p.colourways.length) return { ok: false, message: "A product needs at least one colourway." };
  if (p.compareAt !== null && p.compareAt <= p.basePrice) return { ok: false, message: "The was-price must be higher than the price." };
  if (!Number.isInteger(p.reorderPoint) || p.reorderPoint < 0) return { ok: false, message: "The reorder point must be a whole number." };
  return { ok: true, state: { ...state, products: state.products.map((x) => (x.id === p.id ? normaliseStock(p) : x)) } };
}

export function deleteProduct(state: VantaState, productId: string): VantaState {
  return {
    ...state,
    products: state.products.filter((p) => p.id !== productId),
    cart: state.cart.filter((l) => l.productId !== productId),
    wishlist: state.wishlist.filter((id) => id !== productId),
  };
}

/* ---- promotions ------------------------------------------------------------------------------- */

export function savePromo(state: VantaState, promo: Promo, isNew: boolean): OrderResult {
  const code = promo.code.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,16}$/.test(code)) return { ok: false, message: "Codes use 3 to 16 letters and digits." };
  if (isNew && state.promos.some((p) => p.code === code)) return { ok: false, message: `${code} already exists.` };
  if (promo.type !== "freeship" && !(promo.value > 0)) return { ok: false, message: "Enter a discount value above zero." };
  if (promo.type === "percent" && promo.value > 100) return { ok: false, message: "A percentage cannot exceed 100." };
  if (promo.minSpend < 0) return { ok: false, message: "Minimum spend cannot be negative." };
  if (promo.usageLimit !== null && (!Number.isInteger(promo.usageLimit) || promo.usageLimit < 1)) return { ok: false, message: "The usage limit must be a whole number of at least 1." };
  const clean = { ...promo, code };
  return { ok: true, state: { ...state, promos: isNew ? [...state.promos, clean] : state.promos.map((p) => (p.code === code ? clean : p)) } };
}

export const markNoticesRead = (state: VantaState): VantaState => ({ ...state, notices: state.notices.map((n) => (n.read ? n : { ...n, read: true })) });
