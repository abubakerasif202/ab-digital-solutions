import { test } from "node:test";
import assert from "node:assert/strict";

const L = await import("../app/demo/apps/ember-olive/logic.ts");

// Friday 18 December 2026, 6:30 pm in Sydney (AEDT, UTC+11).
const NOW = Date.UTC(2026, 11, 18, 7, 30);
const MIN = 60_000;

const contact = { name: "Mia Thompson", phone: "02 5550 0123", email: "mia@example.com.au" };

function addDish(state, id, qty = 1, choiceId, extraIds = []) {
  const dish = state.menu.find((d) => d.id === id);
  const line = L.buildLine(dish, { choiceId, extraIds, diet: [], note: "", qty }, `c-${state.cart.length + 1}-${id}`);
  const r = L.addToCart(state, line);
  return r.state;
}

function checkout(state, over = {}) {
  return L.placeOrder(state, { mode: "pickup", slot: null, customer: contact, notes: "", payNow: true, ...over }, NOW);
}

test("Sydney time helpers read the wall clock and opening hours", () => {
  const p = L.sydneyParts(NOW);
  assert.deepEqual([p.d, p.h, p.mi, p.wd], [18, 18, 30, 5]);
  assert.equal(L.isOpen(NOW), true);
  assert.match(L.serviceStatus(NOW).text, /until 11:00 pm/);
  const monday = Date.UTC(2026, 11, 21, 7, 0);
  assert.equal(L.isOpen(monday), false);
  assert.match(L.serviceStatus(monday).text, /Opens Tuesday at 5:00 pm/);
  assert.equal(L.slotLabel(L.sydneyTs(2026, 11, 18, 19, 15)), "7:15 pm");
});

test("cart: choices and extras price the line, identical lines merge, stock caps quantity", () => {
  let s = L.buildSeed(NOW);
  s = addDish(s, "d-ribeye", 1, "mr", ["pep"]);
  assert.equal(s.cart[0].unit, 55);
  assert.equal(s.cart[0].choice, "Medium rare");
  s = addDish(s, "d-ribeye", 1, "mr", ["pep"]);
  assert.equal(s.cart.length, 1);
  assert.equal(s.cart[0].qty, 2);
  // Only 3 mushroom risottos can be made from 0.7 kg at 0.2 kg each.
  assert.equal(L.remainingPortions(s, "d-risotto"), 3);
  const dish = s.menu.find((d) => d.id === "d-risotto");
  const big = L.buildLine(dish, { extraIds: [], diet: [], note: "", qty: 5 }, "x1");
  const r = L.addToCart(s, big);
  assert.equal(r.state.cart.find((l) => l.dishId === "d-risotto").qty, 3);
  assert.match(r.error, /Only 3/);
});

test("pricing: GST is included, delivery fee and minimum, promo codes", () => {
  let s = L.buildSeed(NOW);
  s = addDish(s, "d-ribeye", 1, "mr");
  const pickup = L.priceCart(s.cart, "pickup");
  assert.equal(pickup.total, 52);
  assert.equal(pickup.gst, 4.73);
  const delivery = L.priceCart(s.cart, "delivery");
  assert.equal(delivery.deliveryFee, 8.5);
  assert.equal(delivery.total, 60.5);
  assert.equal(L.priceCart(s.cart, "pickup", "EMBER10").discount, 5.2);
  assert.match(L.priceCart(s.cart, "pickup", "NOPE").promoError, /isn't valid/);
  assert.equal(L.priceCart(s.cart, "pickup", "SHARE5").discount, 5);
  const small = L.buildSeed(NOW);
  const withSalad = addDish(small, "d-salad");
  assert.match(L.priceCart(withSalad.cart, "pickup", "share5").promoError, /Spend \$40/);
  assert.equal(L.priceCart(withSalad.cart, "delivery").minDeliveryShort, 24);
  const big = addDish(addDish(s, "d-lamb", 1, "two"), "d-ribeye", 1, "mr");
  assert.equal(L.priceCart(big.cart, "delivery").deliveryFee, 0);
});

test("validation: address coverage, card Luhn, decline card", () => {
  assert.ok(L.validateAddress({ street: "14 King Street", suburb: "Bondi", postcode: "2026" }).suburb);
  assert.deepEqual(L.validateAddress({ street: "14 King Street", suburb: "newtown", postcode: "2042" }), {});
  assert.ok(L.validateAddress({ street: "14 King Street", suburb: "Newtown", postcode: "2204" }).postcode);
  assert.ok(L.validateAddress({ street: "King Street", suburb: "Newtown", postcode: "2042" }).street);
  assert.equal(L.luhn("4242 4242 4242 4242"), true);
  assert.equal(L.luhn("4242 4242 4242 4241"), false);
  assert.equal(L.luhn("4000 0000 0000 0002"), true);
  assert.equal(L.cardOutcome("4000 0000 0000 0002"), "declined");
  assert.equal(L.cardOutcome("4242 4242 4242 4242"), "ok");
  const ok = { number: "4242 4242 4242 4242", name: "Mia Thompson", expiry: "12/30", cvc: "123" };
  assert.deepEqual(L.validateCard(ok, NOW), {});
  assert.ok(L.validateCard({ ...ok, expiry: "01/25" }, NOW).expiry);
});

test("pickup slots start at least 25 minutes out, on 15 minute marks, inside opening hours", () => {
  const slots = L.pickupSlots(NOW);
  assert.ok(slots.length > 4);
  assert.ok(slots[0] >= NOW + 25 * MIN);
  assert.equal(L.sydneyParts(slots[0]).mi % 15, 0);
  assert.ok(L.sydneyParts(slots.at(-1)).h <= 22);
  // After close it moves to the next open day (Saturday, noon).
  const late = Date.UTC(2026, 11, 18, 13, 0); // midnight Sat
  const next = L.pickupSlots(late);
  assert.equal(L.slotLabel(next[0]), "12:00 pm");
});

test("signature workflow: place, kitchen, tracking, completion adds revenue", () => {
  let s = L.buildSeed(NOW);
  const before = L.todayStats(s, NOW);
  const ribStock = s.ingredients.find((i) => i.id === "ribeye").stock;
  s = addDish(s, "d-ribeye", 2, "mr");
  const placed = checkout(s);
  assert.ok(placed.order, JSON.stringify(placed.errors));
  s = placed.state;
  const id = placed.order.id;
  assert.equal(placed.order.number, "EO-1044");
  // In admin state, kitchen queue (received), mine list, cart cleared.
  assert.equal(s.orders[0].id, id);
  assert.equal(s.orders[0].status, "received");
  assert.equal(s.orders[0].fresh, true);
  assert.deepEqual(s.mine, [id]);
  assert.equal(s.cart.length, 0);
  assert.equal(L.todayStats(s, NOW).byStatus.received, before.byStatus.received + 1);
  // Stock deducted by the recipe (0.35 kg x 2).
  assert.equal(Math.round((ribStock - s.ingredients.find((i) => i.id === "ribeye").stock) * 100) / 100, 0.7);
  // Revenue unchanged until it completes.
  assert.equal(L.todayStats(s, NOW).revenue, before.revenue);
  // Kitchen bumps: received -> preparing -> ready -> completed, the customer reads the same order.
  s = L.advanceOrder(s, id, NOW + MIN);
  assert.equal(s.orders[0].status, "preparing");
  assert.equal(s.orders[0].fresh, false);
  s = L.advanceOrder(s, id, NOW + 2 * MIN);
  assert.equal(L.customerStatusLabel(s.orders[0]), "Ready for pickup");
  s = L.advanceOrder(s, id, NOW + 3 * MIN);
  assert.equal(s.orders[0].status, "completed");
  assert.deepEqual(s.orders[0].timeline.map((t) => t.status), ["received", "preparing", "ready", "completed"]);
  const after = L.todayStats(s, NOW + 3 * MIN);
  assert.equal(after.revenue, Math.round((before.revenue + placed.order.total) * 100) / 100);
  assert.equal(L.advanceOrder(s, id, NOW), s, "completed orders do not advance");
});

test("cancelling returns stock and refunds; the customer can find the order by number", () => {
  let s = L.buildSeed(NOW);
  const stock = s.ingredients.find((i) => i.id === "lamb").stock;
  s = addDish(s, "d-lamb", 2, "one");
  const placed = checkout(s);
  s = placed.state;
  assert.ok(s.ingredients.find((i) => i.id === "lamb").stock < stock);
  assert.equal(L.findOrderByNumber(s, placed.order.number.toLowerCase()).id, placed.order.id);
  assert.equal(L.findOrderByNumber(s, "9999"), undefined);
  s = L.cancelOrder(s, placed.order.id, "cancelled", "Changed my mind", NOW + MIN);
  assert.equal(s.orders[0].status, "cancelled");
  assert.equal(s.orders[0].payment, "refunded");
  assert.equal(s.ingredients.find((i) => i.id === "lamb").stock, stock);
  assert.equal(L.todayStats(s, NOW).revenue, L.todayStats(L.buildSeed(NOW), NOW).revenue);
});

test("checkout validation: delivery address, minimum spend, empty cart, stale stock", () => {
  let s = L.buildSeed(NOW);
  assert.ok(checkout(s).errors.cart);
  s = addDish(s, "d-salad");
  const r = checkout(s, { mode: "delivery", address: { street: "5 Enmore Road", suburb: "Enmore", postcode: "2042", notes: "" } });
  assert.match(r.errors.cart, /minimum/);
  const far = checkout(addDish(s, "d-lamb", 1, "two"), { mode: "delivery", address: { street: "5 Pitt Street", suburb: "Parramatta", postcode: "2150", notes: "" } });
  assert.ok(far.errors.suburb);
  const bad = checkout(s, { customer: { ...contact, email: "nope" } });
  assert.ok(bad.errors.email);
  // The kitchen runs out between adding to cart and paying.
  let t = addDish(L.buildSeed(NOW), "d-risotto", 3);
  t = L.setStock(t, "mushroom", 0);
  const stale = checkout(t);
  assert.match(stale.errors.cart, /sold out/);
});

test("auto-86: an order that uses the last ingredient sells the dish out, a delivery restores it", () => {
  let s = L.buildSeed(NOW);
  assert.equal(L.isSoldOut(s, "d-risotto"), false);
  s = addDish(s, "d-risotto", 3);
  s = checkout(s).state;
  assert.equal(L.isSoldOut(s, "d-risotto"), true);
  assert.equal(L.soldOutReason(s, "d-risotto"), "Sold out tonight");
  assert.equal(L.limitingIngredient(s, "d-risotto"), "Wild mushrooms");
  assert.equal(L.stockLevel(s.ingredients.find((i) => i.id === "mushroom")), "critical");
  s = L.receiveStock(s, "mushroom", 4);
  assert.equal(L.isSoldOut(s, "d-risotto"), false);
  s = L.toggleDish(s, "d-risotto");
  assert.equal(L.isSoldOut(s, "d-risotto"), true);
});

test("reservations: availability from tables, conflicts, 90 minute turns", () => {
  let s = L.buildSeed(NOW);
  const slots = L.slotsForDay(s, 1, 2, NOW);
  assert.ok(slots.length > 5);
  const seven = slots.find((x) => L.slotLabel(x.start) === "7:00 pm");
  assert.equal(seven.available, true);
  const book = (state, start, party = 2) => L.bookReservation(state, { ...contact, party, start, notes: "" }, NOW);
  const first = book(s, seven.start);
  assert.ok(first.reservation, JSON.stringify(first.errors));
  assert.match(first.reservation.ref, /^ER-\d+$/);
  s = first.state;
  assert.equal(s.reservations.at(-1).status, "booked");
  // Book out every table that seats at least 2 and no more than 4 at that time; the next one is refused.
  let guard = 0;
  for (;;) {
    const r = book(s, seven.start);
    if (!r.reservation) {
      assert.ok(r.errors.time);
      break;
    }
    s = r.state;
    guard += 1;
    assert.ok(guard < 20);
  }
  const again = L.slotsForDay(s, 1, 2, NOW).find((x) => x.start === seven.start);
  assert.equal(again.available, false);
  // A booking 90 minutes later frees the same tables.
  const later = L.slotsForDay(s, 1, 2, NOW).find((x) => x.start === seven.start + 90 * MIN);
  assert.equal(later.available, true);
  // Party of 12 is refused, an invalid email too.
  assert.ok(book(s, seven.start + 90 * MIN, 12).errors.party);
  assert.ok(L.bookReservation(s, { ...contact, email: "x", party: 2, start: seven.start + 90 * MIN, notes: "" }, NOW).errors.email);
});

test("tables: seat a booking, request bill, take payment and clear adds a dine-in sale", () => {
  let s = L.buildSeed(NOW);
  const res = s.reservations.find((r) => r.id === "r-seed-1"); // party of 4 on t5
  let r = L.seatReservation(s, res.id, NOW);
  assert.equal(r.error, undefined);
  s = r.state;
  assert.equal(s.tables.find((t) => t.id === "t5").state, "seated");
  assert.equal(s.reservations.find((x) => x.id === res.id).status, "seated");
  assert.ok(L.seatWalkIn(s, "t5", 2, NOW).error, "occupied table");
  assert.ok(L.seatWalkIn(s, "t2", 5, NOW).error, "too many guests for a 2 top");
  s = L.requestBill(s, "t5");
  assert.equal(s.tables.find((t) => t.id === "t5").state, "bill");
  const before = L.todayStats(s, NOW).revenue;
  s = L.closeTable(s, "t5", NOW, 288).state;
  assert.equal(s.tables.find((t) => t.id === "t5").state, "free");
  assert.equal(s.reservations.find((x) => x.id === res.id).status, "completed");
  assert.equal(L.todayStats(s, NOW).revenue, before + 288);
  // Cancel and no-show release the table assignment from availability.
  s = L.setReservationStatus(s, "r-seed-2", "no-show");
  assert.equal(s.reservations.find((x) => x.id === "r-seed-2").status, "no-show");
  assert.equal(L.displayState(s, s.tables.find((t) => t.id === "t3"), NOW), "free");
});

test("inventory, menu editor and cart interplay", () => {
  let s = L.buildSeed(NOW);
  s = L.setStock(s, "barra", 0);
  assert.equal(L.isSoldOut(s, "d-barra"), true);
  s = L.topUpToPar(s);
  assert.equal(s.ingredients.find((i) => i.id === "barra").stock, 8);
  assert.equal(L.stockLevel({ id: "x", name: "x", unit: "kg", stock: 1, par: 8 }), "critical");
  assert.ok(L.validateDish({ name: "", price: 0, desc: "", cat: "share", tags: [] }).name);
  s = L.addDish(s, { name: "Smoked trout rillettes", price: 19, desc: "Whipped trout, dill, toasted rye.", cat: "share", tags: ["DF"] });
  const added = s.menu.at(-1);
  assert.equal(L.isSoldOut(s, added.id), false);
  s = addDish(s, added.id, 2);
  assert.equal(s.cart[0].qty, 2);
  s = L.updateDish(s, added.id, { name: "Smoked trout", price: 21, desc: "Whipped trout and rye.", cat: "share", tags: [] });
  assert.equal(s.menu.at(-1).price, 21);
  s = L.deleteDish(s, added.id);
  assert.equal(s.menu.some((d) => d.id === added.id), false);
  assert.equal(s.cart.length, 0);
});

test("roster: add, clash and overtime warnings, wage totals, copy last week", () => {
  const s0 = L.buildSeed(NOW);
  const key = L.weekKeyOf(NOW);
  const prev = L.weekKeyOf(NOW, -1);
  const stats0 = L.rosterStats(s0.rosters[key], s0.staff);
  assert.ok(stats0.warnings.some((w) => w.kind === "overtime" && w.staffId === "s1"));
  assert.ok(stats0.warnings.some((w) => w.kind === "clash" && w.staffId === "s6"));
  assert.ok(stats0.totalCost > 0);
  assert.equal(L.addShift(s0, key, { staffId: "s2", day: 1, start: 600, end: 540 }).error, "The shift must finish after it starts.");
  const added = L.addShift(s0, key, { staffId: "s2", day: 1, start: 17 * 60, end: 22 * 60 });
  assert.equal(added.state.rosters[key].length, s0.rosters[key].length + 1);
  const id = added.state.rosters[key].at(-1).id;
  const removed = L.removeShift(added.state, key, id);
  assert.equal(removed.rosters[key].length, s0.rosters[key].length);
  // Wage maths: 10 h at $30 plus 2 h overtime at 1.5x.
  const st = L.rosterStats([{ id: "a", staffId: "s8", day: 1, start: 0, end: 600 }, { id: "b", staffId: "s8", day: 2, start: 0, end: 600 }, { id: "c", staffId: "s8", day: 3, start: 0, end: 600 }, { id: "d", staffId: "s8", day: 4, start: 0, end: 600 }], s0.staff);
  assert.equal(st.perStaff.s8.hours, 40);
  assert.equal(st.perStaff.s8.cost, 38 * 30 + 2 * 45);
  const cleared = { ...s0, rosters: { ...s0.rosters, [key]: [] } };
  const copied = L.copyLastWeek(cleared, key, prev);
  assert.equal(copied.state.rosters[key].length, s0.rosters[prev].length);
  assert.notEqual(copied.state.rosters[key][0].id, s0.rosters[prev][0].id);
  assert.ok(L.copyLastWeek(cleared, key, "2000-01-03").error);
});

test("analytics include session orders and respect the range", () => {
  let s = L.buildSeed(NOW);
  const week = L.dailySeries(s, 7, NOW);
  const fortnight = L.dailySeries(s, 14, NOW);
  assert.equal(week.length, 7);
  assert.equal(fortnight.length, 14);
  assert.equal(L.channelSplit(fortnight).length, 3);
  const before = L.topDishes(s, 14).find((d) => d.id === "d-ribeye").qty;
  s = addDish(s, "d-ribeye", 2, "mr");
  s = checkout(s).state;
  assert.equal(L.topDishes(s, 14).find((d) => d.id === "d-ribeye").qty, before + 2);
  assert.ok(L.topDishes(s, 7)[0].qty <= L.topDishes(s, 14)[0].qty + 2);
});
