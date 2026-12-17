import { vkey } from "./catalogue";
import type {
  CartLine, CartPricing, Category, CheckoutDetails, Order, PricedLine, Product, Promo, ShippingMethod, VantaState,
} from "./types";

export const FREE_SHIPPING_THRESHOLD = 150;
export const STANDARD_SHIPPING = 9.95;
export const EXPRESS_SHIPPING = 19.95;
export const DECLINED_CARD = "4000000000000002";
export const STATES = ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"] as const;

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
/** GST contained in a GST-inclusive amount (one eleventh). */
export const gstOf = (inclusive: number) => round2(inclusive / 11);

/* ---- products and variants -------------------------------------------------------------------- */

export const productStock = (p: Product) => Object.values(p.stock).reduce((a, b) => a + b, 0);
export const variantStock = (p: Product, colourId: string, optionId: string) => p.stock[vkey(colourId, optionId)] ?? 0;
export const isOnSale = (p: Product) => p.compareAt !== null && p.compareAt > p.basePrice;
export const variantPrice = (p: Product, optionId: string) => round2(p.basePrice + (p.options.find((o) => o.id === optionId)?.delta ?? 0));
export const variantSku = (p: Product, colourId: string, optionId: string) => `${p.sku}-${colourId.slice(0, 3).toUpperCase()}-${optionId.toUpperCase()}`;
export const stockState = (p: Product): "out" | "low" | "ok" => {
  const total = productStock(p);
  return total <= 0 ? "out" : total <= p.reorderPoint ? "low" : "ok";
};
export const storefrontProducts = (state: VantaState) => state.products.filter((p) => p.status === "active");

export function soldCounts(orders: Order[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const o of orders) {
    if (o.status === "cancelled") continue;
    for (const l of o.lines) out[l.productId] = (out[l.productId] ?? 0) + l.qty;
  }
  return out;
}

/* ---- filtering and sorting -------------------------------------------------------------------- */

export interface ShopFilters {
  category: Category | "all";
  min: number;
  max: number;
  colour: string;
  inStockOnly: boolean;
  onSaleOnly: boolean;
  query: string;
}
export type SortKey = "featured" | "price-asc" | "price-desc" | "newest" | "best";
export const DEFAULT_FILTERS: ShopFilters = { category: "all", min: 0, max: 1000, colour: "all", inStockOnly: false, onSaleOnly: false, query: "" };

export function filterProducts(products: Product[], f: ShopFilters): Product[] {
  const q = f.query.trim().toLowerCase();
  return products.filter((p) => {
    if (f.category !== "all" && p.category !== f.category) return false;
    if (p.basePrice < f.min || p.basePrice > f.max) return false;
    if (f.colour !== "all" && !p.colourways.some((c) => c.id === f.colour)) return false;
    if (f.inStockOnly && productStock(p) <= 0) return false;
    if (f.onSaleOnly && !isOnSale(p)) return false;
    if (q && !`${p.name} ${p.tagline} ${p.category} ${p.colourways.map((c) => c.name).join(" ")}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function sortProducts(products: Product[], sort: SortKey, sold: Record<string, number> = {}): Product[] {
  const list = [...products];
  const by = (fn: (p: Product) => number) => list.sort((a, b) => fn(a) - fn(b) || a.name.localeCompare(b.name));
  if (sort === "price-asc") return by((p) => p.basePrice);
  if (sort === "price-desc") return by((p) => -p.basePrice);
  if (sort === "newest") return by((p) => -p.createdAt);
  if (sort === "best") return by((p) => -(sold[p.id] ?? 0));
  return by((p) => (p.featured ? 0 : 1));
}

/* ---- promotions ------------------------------------------------------------------------------- */

export const normaliseCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");
export const promoUses = (orders: Order[], code: string) => orders.filter((o) => o.promoCode === code && o.status !== "cancelled").length;

export type PromoResult = { ok: true; promo: Promo; discount: number; freeShipping: boolean } | { ok: false; error: string };

export function evaluatePromo(promos: Promo[], orders: Order[], rawCode: string, subtotal: number, now: number): PromoResult {
  const code = normaliseCode(rawCode);
  if (!code) return { ok: false, error: "Enter a promo code." };
  const promo = promos.find((p) => p.code === code);
  if (!promo) return { ok: false, error: `"${code}" is not a valid code.` };
  if (!promo.active) return { ok: false, error: `${code} is no longer available.` };
  if (promo.expiresAt !== null && promo.expiresAt < now) return { ok: false, error: `${code} has expired.` };
  if (promo.usageLimit !== null && promoUses(orders, code) >= promo.usageLimit) return { ok: false, error: `${code} has reached its usage limit.` };
  if (subtotal < promo.minSpend) return { ok: false, error: `Spend ${money(promo.minSpend - subtotal)} more to use ${code} (minimum ${money(promo.minSpend)}).` };
  if (promo.type === "freeship") return { ok: true, promo, discount: 0, freeShipping: true };
  const raw = promo.type === "percent" ? (subtotal * promo.value) / 100 : promo.value;
  return { ok: true, promo, discount: round2(Math.min(raw, subtotal)), freeShipping: false };
}

const money = (n: number) => `$${n.toFixed(2)}`;

/* ---- shipping and cart ------------------------------------------------------------------------ */

export function shippingCost(method: ShippingMethod, discountedSubtotal: number, freeShipping: boolean): number {
  if (method === "express") return round2(freeShipping ? EXPRESS_SHIPPING - STANDARD_SHIPPING : EXPRESS_SHIPPING);
  return freeShipping || discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
}

export function priceLine(products: Product[], line: CartLine, index: number): PricedLine {
  const product = products.find((p) => p.id === line.productId) ?? null;
  const key = vkey(line.colourId, line.optionId);
  const base = { index, key, productId: line.productId, colourId: line.colourId, optionId: line.optionId, qty: line.qty };
  if (!product || product.status !== "active") {
    return { ...base, name: product?.name ?? "Unavailable product", colourName: "", optionLabel: "", sku: "", unitPrice: 0, lineTotal: 0, stock: 0, product, issue: "This product is no longer available." };
  }
  const colourName = product.colourways.find((c) => c.id === line.colourId)?.name ?? "";
  const optionLabel = product.options.find((o) => o.id === line.optionId)?.label ?? "";
  const stock = product.stock[key] ?? 0;
  const unitPrice = variantPrice(product, line.optionId);
  let issue: string | null = null;
  if (!colourName || !optionLabel) issue = "This variant is no longer offered.";
  else if (stock <= 0) issue = `${product.name} in ${colourName} sold out while it was in your cart.`;
  else if (line.qty > stock) issue = `Only ${stock} of ${product.name} (${colourName}) left; you have ${line.qty} in your cart.`;
  return { ...base, name: product.name, colourName, optionLabel, sku: variantSku(product, line.colourId, line.optionId), unitPrice, lineTotal: round2(unitPrice * line.qty), stock, product, issue };
}

export function priceCart(state: VantaState, cart: CartLine[], promoCode: string | null, method: ShippingMethod, now: number): CartPricing {
  const lines = cart.map((l, i) => priceLine(state.products, l, i));
  const subtotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0));
  let discount = 0;
  let promo: Promo | null = null;
  let promoError: string | null = null;
  let freeShipping = false;
  if (promoCode) {
    const r = evaluatePromo(state.promos, state.orders, promoCode, subtotal, now);
    if (r.ok) { promo = r.promo; discount = r.discount; freeShipping = r.freeShipping; } else promoError = r.error;
  }
  const discounted = round2(subtotal - discount);
  const shipping = lines.length ? shippingCost(method, discounted, freeShipping) : 0;
  const total = round2(discounted + shipping);
  return {
    lines, itemCount: lines.reduce((s, l) => s + l.qty, 0), subtotal, discount, promo, promoError, shipping, total, gst: gstOf(total),
    issues: lines.flatMap((l) => (l.issue ? [l.issue] : [])),
    freeShipGap: round2(Math.max(0, FREE_SHIPPING_THRESHOLD - discounted)),
  };
}

/** Add to a cart, merging identical lines and capping at stock. Pure. */
export function addToCart(cart: CartLine[], line: CartLine, maxQty: number): CartLine[] {
  const at = cart.findIndex((l) => l.productId === line.productId && l.colourId === line.colourId && l.optionId === line.optionId);
  if (at < 0) return [...cart, { ...line, qty: Math.min(line.qty, Math.max(1, maxQty)) }];
  return cart.map((l, i) => (i === at ? { ...l, qty: Math.min(l.qty + line.qty, Math.max(1, maxQty)) } : l));
}

/* ---- checkout validation ---------------------------------------------------------------------- */

export function luhn(digits: string): boolean {
  const d = digits.replace(/\s+/g, "");
  if (!/^\d{12,19}$/.test(d)) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}

const RANGES: Record<string, [number, number][]> = {
  NSW: [[1000, 1999], [2000, 2599], [2619, 2898], [2921, 2999]],
  ACT: [[200, 299], [2600, 2618], [2900, 2920]],
  VIC: [[3000, 3999], [8000, 8999]],
  QLD: [[4000, 4999], [9000, 9999]],
  SA: [[5000, 5999]],
  WA: [[6000, 6797], [6800, 6999]],
  TAS: [[7000, 7999]],
  NT: [[800, 999]],
};
export const postcodeMatchesState = (postcode: string, state: string) => {
  if (!/^\d{4}$/.test(postcode)) return false;
  const n = Number(postcode);
  return (RANGES[state] ?? []).some(([a, b]) => n >= a && n <= b);
};

export function validateExpiry(expiry: string, now: number): string | null {
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(expiry.trim());
  if (!m) return "Use MM/YY.";
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return "Enter a valid month.";
  const d = new Date(now);
  if (year < d.getFullYear() || (year === d.getFullYear() && month < d.getMonth() + 1)) return "This card has expired.";
  return null;
}

export function validateCheckout(d: CheckoutDetails, now: number): Record<string, string> {
  const e: Record<string, string> = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) e.email = "Enter a valid email address.";
  if (d.name.trim().length < 2) e.name = "Enter your full name.";
  const phone = d.phone.replace(/[\s()-]/g, "");
  if (phone && !/^(0[2-478]\d{8}|\+?61[2-478]\d{8}|13\d{4}|1300\d{6}|1800\d{6})$/.test(phone)) e.phone = "Enter an Australian phone number, such as 0400 000 123.";
  if (d.line1.trim().length < 4) e.line1 = "Enter your street address.";
  if (d.suburb.trim().length < 2) e.suburb = "Enter your suburb.";
  if (!(STATES as readonly string[]).includes(d.state)) e.state = "Choose a state or territory.";
  if (!/^\d{4}$/.test(d.postcode)) e.postcode = "Enter a 4-digit postcode.";
  else if (!e.state && !postcodeMatchesState(d.postcode, d.state)) e.postcode = `That postcode is not in ${d.state}.`;
  const card = d.cardNumber.replace(/\s+/g, "");
  if (!luhn(card)) e.cardNumber = "That card number is not valid.";
  const exp = validateExpiry(d.expiry, now);
  if (exp) e.expiry = exp;
  if (!/^\d{3,4}$/.test(d.cvc.trim())) e.cvc = "Enter the 3 or 4 digit code.";
  return e;
}

export const isDeclinedCard = (cardNumber: string) => cardNumber.replace(/\s+/g, "") === DECLINED_CARD;
