import { test } from "node:test";
import assert from "node:assert/strict";

const L = await import("../app/demo/apps/vanta/logic.ts");

const NOW = new Date(2026, 11, 17, 14, 0, 0).getTime();
const DAY = 86_400_000;
const details = {
  email: "Test.Buyer@example.com", name: "Test Buyer", phone: "0400 000 123", line1: "12 Crown St", suburb: "Surry Hills", state: "NSW", postcode: "2010",
  cardNumber: "4242 4242 4242 4242", expiry: "12/30", cvc: "123",
};
const fresh = () => L.seedState(NOW);
const product = (s, id) => s.products.find((p) => p.id === id);
const line = (s, id, qty = 1, optionIndex = 0, colourIndex = 0) => {
  const p = product(s, id);
  return { productId: id, colourId: p.colourways[colourIndex].id, optionId: p.options[optionIndex].id, qty };
};
const withCart = (s, cart, promoCode = null) => ({ ...s, cart, promoCode });
const net = (s) => L.analytics(s, 30, NOW);

test("filters combine and sorting is stable", () => {
  const s = fresh();
  assert.equal(L.filterProducts(s.products, L.DEFAULT_FILTERS).length, s.products.length);
  assert.ok(L.filterProducts(s.products, { ...L.DEFAULT_FILTERS, category: "audio" }).every((p) => p.category === "audio"));
  assert.ok(L.filterProducts(s.products, { ...L.DEFAULT_FILTERS, onSaleOnly: true }).every(L.isOnSale));
  assert.ok(L.filterProducts(s.products, { ...L.DEFAULT_FILTERS, min: 100, max: 250 }).every((p) => p.basePrice >= 100 && p.basePrice <= 250));
  assert.ok(L.filterProducts(s.products, { ...L.DEFAULT_FILTERS, colour: "sage" }).every((p) => p.colourways.some((c) => c.id === "sage")));
  assert.equal(L.filterProducts(s.products, { ...L.DEFAULT_FILTERS, query: "zzzz-nothing" }).length, 0);
  assert.ok(L.filterProducts(s.products, { ...L.DEFAULT_FILTERS, query: "earbuds" }).some((p) => p.id === "halo"));
  const sold = L.soldCounts(s.orders);
  const best = L.sortProducts(s.products, "best", sold);
  assert.ok((sold[best[0].id] ?? 0) >= (sold[best[best.length - 1].id] ?? 0));
  const asc = L.sortProducts(s.products, "price-asc").map((p) => p.basePrice);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  assert.equal(L.sortProducts(s.products, "price-desc")[0].basePrice, Math.max(...s.products.map((p) => p.basePrice)));
  assert.equal(L.sortProducts(s.products, "newest")[0].id, "eclipse");
  const out = { ...s, products: s.products.map((p) => (p.id === "halo" ? { ...p, stock: Object.fromEntries(Object.keys(p.stock).map((k) => [k, 0])) } : p)) };
  assert.ok(!L.filterProducts(out.products, { ...L.DEFAULT_FILTERS, inStockOnly: true }).some((p) => p.id === "halo"));
});

test("variants change price and sku", () => {
  const s = fresh();
  const m = product(s, "meridian");
  assert.equal(L.variantPrice(m, "std"), 449);
  assert.equal(L.variantPrice(m, "case"), 489);
  assert.notEqual(L.variantSku(m, "graphite", "std"), L.variantSku(m, "silver", "case"));
});

test("cart totals are GST-inclusive and shipping tiers apply", () => {
  const s = fresh();
  let p = L.priceCart(s, [line(s, "passport")], null, "standard", NOW);
  assert.equal(p.subtotal, 119);
  assert.equal(p.shipping, L.STANDARD_SHIPPING);
  assert.equal(p.total, 128.95);
  assert.equal(p.gst, L.round2(128.95 / 11));
  p = L.priceCart(s, [line(s, "passport", 2)], null, "standard", NOW);
  assert.equal(p.subtotal, 238);
  assert.equal(p.shipping, 0, "free over the threshold");
  p = L.priceCart(s, [line(s, "passport", 2)], null, "express", NOW);
  assert.equal(p.shipping, L.EXPRESS_SHIPPING);
  assert.equal(L.priceCart(s, [], null, "standard", NOW).total, 0);
  assert.equal(L.priceCart(s, [line(s, "passport")], null, "standard", NOW).freeShipGap, 31);
});

test("promo codes: percentage, fixed, free shipping, minimum spend, expiry, disabled, limits", () => {
  const s = fresh();
  const cart = [line(s, "orbit")];
  const ten = L.priceCart(s, cart, "vanta10", "standard", NOW);
  assert.equal(ten.promo?.code, "VANTA10");
  assert.equal(ten.discount, 23.9);
  assert.equal(ten.shipping, 0);
  assert.equal(L.priceCart(s, cart, "WELCOME15", "standard", NOW).discount, 15);
  assert.equal(L.priceCart(s, [line(s, "passport")], "WELCOME15", "standard", NOW).promoError?.includes("Spend"), true);
  assert.equal(L.priceCart(s, [line(s, "cairn")], "FREESHIP", "standard", NOW).shipping, 0);
  assert.equal(L.priceCart(s, [line(s, "cairn")], "FREESHIP", "express", NOW).shipping, 10);
  assert.match(L.priceCart(s, cart, "SPRING20", "standard", NOW).promoError, /expired/);
  assert.match(L.priceCart(s, cart, "BOXING", "standard", NOW).promoError, /no longer available/);
  assert.match(L.priceCart(s, cart, "NOPE", "standard", NOW).promoError, /not a valid code/);
  assert.match(L.priceCart(s, cart, "VIP25", "standard", NOW).promoError, /usage limit/);
  assert.equal(L.priceCart(s, cart, "NOPE", "standard", NOW).discount, 0);
});

test("checkout validation: Luhn, expiry, Australian postcodes", () => {
  assert.equal(L.luhn("4242 4242 4242 4242"), true);
  assert.equal(L.luhn("4242 4242 4242 4243"), false);
  assert.deepEqual(L.validateCheckout(details, NOW), {});
  assert.ok(L.validateCheckout({ ...details, postcode: "3000" }, NOW).postcode);
  assert.equal(L.postcodeMatchesState("3000", "VIC"), true);
  assert.equal(L.postcodeMatchesState("2600", "ACT"), true);
  assert.equal(L.postcodeMatchesState("0820", "NT"), true);
  assert.ok(L.validateCheckout({ ...details, expiry: "01/20" }, NOW).expiry);
  assert.ok(L.validateCheckout({ ...details, phone: "12345" }, NOW).phone);
  assert.equal(L.validateCheckout({ ...details, phone: "" }, NOW).phone, undefined, "phone is optional");
  assert.ok(L.validateCheckout({ ...details, email: "nope" }, NOW).email);
  assert.ok(L.validateCheckout({ ...details, cvc: "1" }, NOW).cvc);
});

test("placing an order updates stock, revenue, orders, analytics, history and alerts consistently", () => {
  const base0 = fresh();
  const s = withCart(base0, [line(base0, "charger", 3)], "VANTA10");
  const before = net(s);
  const stockBefore = L.productStock(product(s, "charger"));
  const key = `${s.cart[0].colourId}|${s.cart[0].optionId}`;
  const keyBefore = product(s, "charger").stock[key];
  const insightsBefore = L.insights(s, NOW).map((i) => i.headline).join("|");
  const r = L.placeOrder(s, details, "standard", NOW);
  assert.equal(r.ok, true);
  const next = r.state;
  assert.equal(L.productStock(product(next, "charger")), stockBefore - 3);
  assert.equal(product(next, "charger").stock[key], keyBefore - 3);
  assert.equal(next.orders.length, s.orders.length + 1);
  assert.equal(r.order.id, `VO-${s.nextOrderNo}`);
  assert.equal(r.order.discount, 38.7);
  assert.equal(r.order.total, L.round2(387 - 38.7));
  assert.deepEqual(next.cart, []);
  assert.equal(next.promoCode, null);
  assert.equal(next.highlightOrderId, r.order.id);
  assert.deepEqual(next.sessionOrderIds, [r.order.id]);
  assert.ok(next.stockLog.some((l) => l.delta === -3 && l.reason.includes(r.order.id)));
  const after = net(next);
  assert.equal(after.kpis.orders.value, before.kpis.orders.value + 1);
  assert.equal(L.round2(after.kpis.revenue.value - before.kpis.revenue.value), r.order.total);
  assert.equal(L.round2(after.days.at(-1).revenue - before.days.at(-1).revenue), r.order.total);
  assert.equal(after.days.at(-1).orders, before.days.at(-1).orders + 1);
  assert.equal(after.kpis.units.value, before.kpis.units.value + 3);
  assert.ok(after.kpis.aov.value > 0);
  assert.ok(L.productStock(product(s, "charger")) > product(s, "charger").reorderPoint, "starts healthy");
  assert.ok(next.notices.some((n) => n.kind === "low-stock" && n.productId === "charger" && !n.read), "crossing the reorder point raises an alert");
  assert.ok(next.notices.some((n) => n.kind === "order" && !n.read));
  assert.notEqual(L.insights(next, NOW).map((i) => i.headline).join("|"), insightsBefore);
  const row = L.customerRows(next).find((c) => c.email === "test.buyer@example.com");
  assert.equal(row.orders, 1);
  assert.equal(row.segment, "New");
  assert.equal(L.promoUses(next.orders, "VANTA10"), L.promoUses(s.orders, "VANTA10") + 1);
});

test("crossing the reorder point raises a low-stock alert", () => {
  const b = fresh();
  const p = product(b, "orbit");
  const total = L.productStock(p);
  const key = Object.keys(p.stock).find((k) => p.stock[k] > 0);
  let lowered = b;
  let excess = total - p.reorderPoint - 1;
  for (const k of Object.keys(p.stock)) {
    const cut = Math.min(excess, p.stock[k] - (k === key ? 3 : 0));
    if (cut > 0) { lowered = L.adjustStock(lowered, "orbit", k, -cut, "Stocktake", NOW).state; excess -= cut; }
  }
  assert.equal(L.productStock(product(lowered, "orbit")), p.reorderPoint + 1 + excess);
  const cart = [{ productId: "orbit", colourId: key.split("|")[0], optionId: key.split("|")[1], qty: 2 }];
  const r = L.placeOrder(withCart(lowered, cart), details, "standard", NOW);
  assert.equal(r.ok, true);
  assert.equal(r.state.notices.some((n) => n.kind === "low-stock" && n.productId === "orbit" && !n.read), true);
});

test("a declined card, invalid details and an empty cart leave state untouched", () => {
  const b = fresh();
  const s = withCart(b, [line(b, "orbit")]);
  const declined = L.placeOrder(s, { ...details, cardNumber: "4000 0000 0000 0002" }, "standard", NOW);
  assert.equal(declined.ok, false);
  assert.equal(declined.error, "declined");
  assert.equal(L.productStock(product(s, "orbit")), L.productStock(product(b, "orbit")));
  assert.equal(s.orders.length, b.orders.length);
  assert.equal(L.placeOrder(s, { ...details, postcode: "9999" }, "standard", NOW).error, "invalid");
  assert.equal(L.placeOrder({ ...s, cart: [] }, details, "standard", NOW).error, "empty");
  assert.equal(L.placeOrder({ ...s, promoCode: "SPRING20" }, details, "standard", NOW).error, "promo");
});

test("stock race: stock that ran out while in the cart blocks checkout and the cart can be fixed", () => {
  const s0 = fresh();
  const cart = [line(s0, "chronos", 2)];
  const s = withCart(s0, cart);
  const key = `${cart[0].colourId}|${cart[0].optionId}`;
  const reduced = L.adjustStock(s, "chronos", key, -(product(s, "chronos").stock[key] - 1), "Damaged in transit", NOW);
  assert.equal(reduced.ok, true);
  const race = L.placeOrder(reduced.state, details, "standard", NOW);
  assert.equal(race.ok, false);
  assert.equal(race.error, "stock");
  assert.match(race.issues[0], /Only 1/);
  assert.equal(reduced.state.orders.length, s.orders.length);
  const fixed = { ...reduced.state, cart: [{ ...cart[0], qty: 1 }] };
  assert.equal(L.placeOrder(fixed, details, "standard", NOW).ok, true);
  const zero = L.adjustStock(s, "chronos", key, -999, "Written off", NOW).state;
  assert.equal(product(zero, "chronos").stock[key], 0);
  assert.match(L.priceCart(zero, cart, null, "standard", NOW).issues[0], /sold out/);
});

test("refunds reverse revenue, restock on request and show on the order", () => {
  const b = fresh();
  const placed = L.placeOrder(withCart(b, [line(b, "halo", 2)]), details, "standard", NOW);
  const state = placed.state;
  const id = placed.order.id;
  const base = net(state);
  const unitsBefore = L.productStock(product(state, "halo"));
  const partial = L.refundOrder(state, { orderId: id, mode: "partial", lines: [{ index: 0, qty: 1 }], reason: "Arrived damaged", restock: true }, NOW);
  assert.equal(partial.ok, true);
  const order = partial.state.orders.find((o) => o.id === id);
  assert.equal(order.refunds.length, 1);
  assert.equal(order.lines[0].refundedQty, 1);
  assert.equal(order.refundedTotal, 249);
  assert.equal(L.productStock(product(partial.state, "halo")), unitsBefore + 1);
  const after = net(partial.state);
  assert.equal(L.round2(base.kpis.revenue.value - after.kpis.revenue.value), 249);
  assert.ok(after.kpis.refundRate.value > base.kpis.refundRate.value);
  assert.equal(after.kpis.units.value, base.kpis.units.value - 1);
  assert.equal(L.refundOrder(partial.state, { orderId: id, mode: "partial", lines: [{ index: 0, qty: 2 }], reason: "x", restock: false }, NOW).ok, false);
  const full = L.refundOrder(partial.state, { orderId: id, mode: "full", lines: [], reason: "Changed my mind", restock: false }, NOW);
  assert.equal(full.ok, true);
  const done = full.state.orders.find((o) => o.id === id);
  assert.equal(done.refundedTotal, done.total);
  assert.equal(L.productStock(product(full.state, "halo")), unitsBefore + 1, "no restock when switched off");
  assert.equal(L.refundOrder(full.state, { orderId: id, mode: "full", lines: [], reason: "again", restock: false }, NOW).ok, false);
  assert.equal(L.refundOrder(state, { orderId: id, mode: "full", lines: [], reason: "", restock: false }, NOW).ok, false);
});

test("fulfilment walks Placed to Delivered with tracking events, and cancelling restocks", () => {
  const b = fresh();
  const placed = L.placeOrder(withCart(b, [line(b, "cairn")]), details, "standard", NOW);
  const state = placed.state;
  const id = placed.order.id;
  const units = L.productStock(product(state, "cairn"));
  const packed = L.advanceOrder(state, id, NOW + 1000);
  assert.equal(packed.state.orders.find((o) => o.id === id).status, "packed");
  assert.equal(L.advanceOrder(packed.state, id, NOW, "bad!").ok, false);
  const shipped = L.advanceOrder(packed.state, id, NOW + 2000, "hl123456789");
  const so = shipped.state.orders.find((o) => o.id === id);
  assert.equal(so.status, "shipped");
  assert.equal(so.tracking.number, "HL123456789");
  const delivered = L.advanceOrder(shipped.state, id, NOW + 3000);
  const dor = delivered.state.orders.find((o) => o.id === id);
  assert.equal(dor.status, "delivered");
  assert.ok(dor.events.length >= 5);
  assert.equal(L.advanceOrder(delivered.state, id, NOW).ok, false);
  assert.equal(L.cancelOrder(delivered.state, id, NOW).ok, false);
  const cancelled = L.cancelOrder(state, id, NOW + 10);
  assert.equal(cancelled.ok, true);
  assert.equal(L.productStock(product(cancelled.state, "cairn")), units + 1);
  assert.equal(net(cancelled.state).kpis.orders.value, net(b).kpis.orders.value);
  assert.equal(L.addOrderNote(state, id, "  ").ok, false);
  assert.deepEqual(L.addOrderNote(state, id, "Gift wrap").state.orders.find((o) => o.id === id).notes, ["Gift wrap"]);
});

test("inventory adjustments are logged, validated and raise alerts when crossing the threshold", () => {
  const s = fresh();
  const p = product(s, "tower");
  const key = Object.keys(p.stock)[0];
  assert.equal(L.adjustStock(s, "tower", key, 0, "x", NOW).ok, false);
  assert.equal(L.adjustStock(s, "tower", key, 5, "", NOW).ok, false);
  assert.equal(L.adjustStock(s, "tower", "nope|x", 5, "x", NOW).ok, false);
  const received = L.adjustStock(s, "tower", key, 10, "Received delivery", NOW);
  assert.equal(product(received.state, "tower").stock[key], p.stock[key] + 10);
  assert.equal(received.state.stockLog[0].reason, "Received delivery");
  assert.equal(received.state.notices.length, s.notices.length);
  const total = L.productStock(p);
  const low = L.adjustStock(s, "tower", key, -Math.min(p.stock[key], total - p.reorderPoint), "Stocktake", NOW);
  assert.equal(L.productStock(product(low.state, "tower")) <= p.reorderPoint, low.state.notices.length > s.notices.length);
  assert.equal(L.inventoryAlerts(low.state.products).some((x) => x.id === "tower"), L.productStock(product(low.state, "tower")) <= p.reorderPoint);
});

test("insights name the products closest to stock-out, rank by urgency and include today", () => {
  const base = L.insights(fresh(), NOW);
  assert.ok(base.some((i) => /from stock-out/.test(i.headline) || /out of stock/.test(i.headline)));
  assert.ok(base.every((i, n) => n === 0 || base[n - 1].rank >= i.rank));
  assert.ok(base.some((i) => i.id === "today"));
});

test("analytics ranges cover the right number of days and the previous period", () => {
  const s = fresh();
  for (const range of [7, 30, 90]) {
    const a = L.analytics(s, range, NOW);
    assert.equal(a.days.length, range);
    assert.equal(a.previous.length, range);
    assert.ok(a.previous.at(-1).ts < a.days[0].ts);
    assert.equal(L.round2(a.days.reduce((t, d) => t + d.revenue, 0)), L.round2(a.kpis.revenue.value));
  }
  const a = L.analytics(s, 30, NOW);
  assert.ok(a.byCategory.length > 3 && a.topProducts.length === 6 && a.byState[0].value >= a.byState.at(-1).value);
});

test("catalogue management: add, edit, delete products and promo codes", () => {
  const b = fresh();
  const s = withCart({ ...b, wishlist: ["halo"] }, [line(b, "halo")]);
  const added = L.createProduct(s, { name: "Test Object", category: "desk", form: "charger", price: 99, units: 12, colours: ["bone", "ink"] }, NOW);
  assert.equal(added.ok, true);
  assert.equal(added.state.products[0].name, "Test Object");
  assert.equal(L.storefrontProducts(added.state)[0].id, added.product.id);
  assert.equal(L.createProduct(s, { name: "", category: "desk", form: "charger", price: 99, units: 1, colours: ["bone"] }, NOW).ok, false);
  assert.equal(L.createProduct(s, { name: "X Y", category: "desk", form: "charger", price: -1, units: 1, colours: ["bone"] }, NOW).ok, false);
  const draft = L.saveProduct(added.state, { ...added.product, status: "draft" });
  assert.equal(L.storefrontProducts(draft.state).some((p) => p.id === added.product.id), false);
  assert.equal(L.saveProduct(added.state, { ...added.product, compareAt: 50 }).ok, false);
  const fewer = L.saveProduct(added.state, { ...added.product, colourways: added.product.colourways.slice(0, 1) });
  assert.equal(Object.keys(fewer.state.products[0].stock).length, 1);
  const gone = L.deleteProduct(s, "halo");
  assert.equal(gone.products.some((p) => p.id === "halo"), false);
  assert.deepEqual(gone.cart, []);
  assert.deepEqual(gone.wishlist, []);
  const promo = { code: "test5", type: "fixed", value: 5, minSpend: 0, expiresAt: null, usageLimit: 2, active: true, description: "" };
  const made = L.savePromo(s, promo, true);
  assert.equal(made.ok, true);
  assert.equal(L.priceCart(made.state, [line(s, "orbit")], "TEST5", "standard", NOW).discount, 5);
  assert.equal(L.savePromo(made.state, promo, true).ok, false);
  assert.equal(L.savePromo(s, { ...promo, code: "x" }, true).ok, false);
  assert.equal(L.savePromo(s, { ...promo, type: "percent", value: 150 }, true).ok, false);
  const off = L.savePromo(made.state, { ...made.state.promos.at(-1), active: false }, false);
  assert.match(L.priceCart(off.state, [line(s, "orbit")], "TEST5", "standard", NOW).promoError, /no longer available/);
  const expired = L.savePromo(made.state, { ...made.state.promos.at(-1), expiresAt: NOW - DAY }, false);
  assert.match(L.priceCart(expired.state, [line(s, "orbit")], "TEST5", "standard", NOW).promoError, /expired/);
});

test("adding to the cart merges identical lines and caps at stock", () => {
  const cart = L.addToCart([], { productId: "a", colourId: "x", optionId: "y", qty: 2 }, 3);
  const merged = L.addToCart(cart, { productId: "a", colourId: "x", optionId: "y", qty: 5 }, 3);
  assert.deepEqual(merged, [{ productId: "a", colourId: "x", optionId: "y", qty: 3 }]);
  assert.equal(L.addToCart(merged, { productId: "b", colourId: "x", optionId: "y", qty: 1 }, 3).length, 2);
});
