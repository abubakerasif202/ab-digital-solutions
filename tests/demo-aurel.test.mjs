import { test } from "node:test";
import assert from "node:assert/strict";
const L = await import("../app/demo/apps/aurel/logic.ts");

// A fixed Thursday, 10:00 local time.
const NOW = new Date(2026, 11, 17, 10, 0, 0).getTime();
const seed = () => L.buildSeed(NOW);
const ana = { name: "Ana Petrov", email: "ana.petrov@example.com.au", phone: "0400 555 777" };

test("seed has 14 to 18 listings with 4 to 6 art shots, visible ones public", () => {
  const s = seed();
  assert.ok(s.listings.length >= 14 && s.listings.length <= 18);
  for (const l of s.listings) assert.ok(l.art.shots.length >= 4 && l.art.shots.length <= 6, l.id);
  assert.ok(s.listings.some((l) => l.status === "draft"));
  assert.ok(s.listings.some((l) => l.status === "sold"));
  const visible = L.searchListings(s.listings, L.DEFAULT_FILTERS);
  assert.ok(visible.every((l) => l.status === "live" || l.status === "under-offer"));
});

test("search filters by suburb, type, price, beds and text; sorts and reports empty", () => {
  const s = seed();
  const all = L.searchListings(s.listings, L.DEFAULT_FILTERS);
  const mosman = L.searchListings(s.listings, { ...L.DEFAULT_FILTERS, suburbs: ["Mosman"] });
  assert.ok(mosman.length >= 2 && mosman.every((l) => l.suburb === "Mosman"));
  const terraces = L.searchListings(s.listings, { ...L.DEFAULT_FILTERS, type: "terrace" });
  assert.ok(terraces.length >= 2 && terraces.every((l) => l.type === "terrace"));
  const band = L.searchListings(s.listings, { ...L.DEFAULT_FILTERS, minPrice: 2_000_000, maxPrice: 4_000_000 });
  assert.ok(band.length > 0 && band.every((l) => l.price >= 2_000_000 && l.price <= 4_000_000));
  const big = L.searchListings(s.listings, { ...L.DEFAULT_FILTERS, beds: 5 });
  assert.ok(big.every((l) => l.beds >= 5));
  assert.ok(L.searchListings(s.listings, { ...L.DEFAULT_FILTERS, query: "wolseley" }).length === 1);
  assert.equal(L.searchListings(s.listings, { ...L.DEFAULT_FILTERS, query: "zzz" }).length, 0);
  const asc = L.searchListings(s.listings, { ...L.DEFAULT_FILTERS, sort: "price-asc" }).map((l) => l.price);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  const desc = L.searchListings(s.listings, { ...L.DEFAULT_FILTERS, sort: "price-desc" }).map((l) => l.price);
  assert.deepEqual(desc, [...desc].sort((a, b) => b - a));
  const newest = L.searchListings(s.listings, L.DEFAULT_FILTERS).map((l) => l.listedAt);
  assert.deepEqual(newest, [...newest].sort((a, b) => b - a));
  assert.equal(all.length, L.searchListings(s.listings, { ...L.DEFAULT_FILTERS, sort: "price-desc" }).length);
  assert.equal(L.filtersActive(L.DEFAULT_FILTERS), false);
  assert.equal(L.filtersActive({ ...L.DEFAULT_FILTERS, beds: 2 }), true);
  assert.deepEqual(L.suggest(s.listings, "mos"), ["Mosman"]);
});

test("repayment uses the standard amortisation formula", () => {
  const r = L.repayment({ price: 1_000_000, depositPct: 20, ratePct: 6, years: 30, frequency: "monthly" });
  assert.equal(r.loan, 800_000);
  assert.equal(r.deposit, 200_000);
  assert.ok(Math.abs(r.payment - 4796.4) < 0.5, `payment ${r.payment}`);
  assert.ok(Math.abs(r.totalInterest - (r.payment * 360 - 800_000)) < 1e-6);
  assert.equal(r.balances.length, 31);
  assert.equal(r.balances[0], 800_000);
  assert.equal(r.balances[30], 0);
  assert.ok(r.balances[10] < r.balances[0] && r.balances[10] > r.balances[20]);
  const weekly = L.repayment({ price: 1_000_000, depositPct: 20, ratePct: 6, years: 30, frequency: "weekly" });
  assert.ok(weekly.payment < r.payment / 4 && weekly.payment > r.payment / 4.5);
  const zero = L.repayment({ price: 600_000, depositPct: 50, ratePct: 0, years: 10, frequency: "monthly" });
  assert.equal(zero.totalInterest, 0);
  assert.equal(zero.payment, 2500);
  assert.equal(L.repayment({ price: 500_000, depositPct: 100, ratePct: 5, years: 25, frequency: "monthly" }).payment, 0);
});

test("contact validation reports each bad field", () => {
  assert.deepEqual(L.validateContact(ana), {});
  const bad = L.validateContact({ name: "A", email: "nope", phone: "12" });
  assert.ok(bad.name && bad.email && bad.phone);
});

test("booking an inspection creates the event, lead, deal and inbox thread", () => {
  const s = seed();
  const listing = s.listings.find((l) => l.id === "l-wolseley");
  const slot = L.listedSlots(s, listing, NOW).find((x) => x.free);
  assert.ok(slot, "a free listed slot exists");
  const r = L.bookInspection(s, { listingId: listing.id, start: slot.start, kind: "open", contact: ana, notes: "Bringing my architect." }, NOW + 1000);
  assert.equal(r.ok, true);
  assert.match(r.ref, /^AUR-\d+$/);
  assert.equal(r.event.agentId, listing.agentId);
  assert.equal(r.event.start, slot.start);
  assert.ok(r.state.events.some((e) => e.id === r.event.id && e.status === "scheduled"));
  const lead = r.state.leads.find((l) => l.id === r.leadId);
  assert.equal(lead.email, ana.email);
  assert.equal(lead.source, "Inspection booking");
  const deal = r.state.deals.find((d) => d.id === r.dealId);
  assert.equal(deal.stage, "inspection");
  assert.equal(deal.listingId, listing.id);
  const thread = r.state.threads.find((t) => t.id === r.threadId);
  assert.equal(thread.unread, true);
  assert.equal(thread.leadId, lead.id);
  assert.equal(L.unreadCount(r.state), L.unreadCount(s) + 1);
  assert.equal(r.state.listings.find((l) => l.id === listing.id).enquiries, listing.enquiries + 1);
  // The slot is now taken and cannot be booked twice.
  const again = L.bookInspection(r.state, { listingId: listing.id, start: slot.start, kind: "open", contact: { ...ana, email: "other@example.com.au" }, notes: "" }, NOW + 2000);
  assert.deepEqual([again.ok, again.error], [false, "slot-taken"]);
  assert.equal(L.listedSlots(r.state, listing, NOW).find((x) => x.start === slot.start).free, false);
  // The original state is not mutated.
  assert.equal(s.events.some((e) => e.id === r.event.id), false);
});

test("booking rejects invalid input, past times and conflicts, and reuses an existing lead", () => {
  const s = seed();
  const listing = s.listings.find((l) => l.id === "l-glenmore");
  const start = L.listedSlots(s, listing, NOW).find((x) => x.free).start;
  const invalid = L.bookInspection(s, { listingId: listing.id, start, kind: "open", contact: { ...ana, email: "bad" }, notes: "" }, NOW);
  assert.deepEqual([invalid.ok, invalid.error], [false, "invalid"]);
  assert.ok(invalid.errors.email);
  const past = L.bookInspection(s, { listingId: listing.id, start: NOW - 3600_000, kind: "open", contact: ana, notes: "" }, NOW);
  assert.equal(past.error, "past");
  const draft = L.bookInspection(s, { listingId: "l-longueville", start, kind: "open", contact: ana, notes: "" }, NOW);
  assert.equal(draft.error, "unavailable");
  const first = L.bookInspection(s, { listingId: listing.id, start, kind: "open", contact: ana, notes: "" }, NOW);
  const day = L.startOfDay(start) + 30 * 60_000 * 2 * 9; // 9:00 on the same day
  const privateSlot = L.privateSlots(first.state, listing, day, NOW).find((x) => x.free);
  const second = L.bookInspection(first.state, { listingId: listing.id, start: privateSlot.start, kind: "private", contact: ana, notes: "" }, NOW);
  assert.equal(second.ok, true);
  assert.equal(second.event.kind, "private");
  assert.equal(second.leadId, first.leadId, "same email reuses the lead");
  assert.equal(second.dealId, first.dealId, "same listing reuses the deal");
  assert.equal(second.state.leads.length, first.state.leads.length);
  assert.equal(second.state.deals.length, first.state.deals.length);
});

test("private slots hide times that are taken or too soon", () => {
  const s = seed();
  const listing = s.listings.find((l) => l.id === "l-wolseley");
  const today = L.startOfDay(NOW);
  const slots = L.privateSlots(s, listing, today, NOW);
  assert.ok(slots.every((x) => x.start > NOW + 3600_000));
  const tomorrow = L.privateSlots(s, listing, L.addDays(today, 1), NOW);
  assert.equal(tomorrow.length, 18);
  const taken = L.bookInspection(s, { listingId: listing.id, start: tomorrow[2].start, kind: "private", contact: ana, notes: "" }, NOW);
  assert.equal(L.privateSlots(taken.state, listing, L.addDays(today, 1), NOW)[2].free, false);
  assert.equal(L.privateSlots(taken.state, listing, L.addDays(today, 1), NOW)[3].free, false, "overlaps the 45 minute booking");
});

test("enquiries create a lead, deal and unread message", () => {
  const s = seed();
  const bad = L.submitEnquiry(s, { listingId: "l-cove", agentId: "ag-isla", contact: ana, message: "hi" }, NOW);
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.message);
  const r = L.submitEnquiry(s, { listingId: "l-cove", agentId: "ag-isla", contact: ana, message: "Could I see the boathouse plans?" }, NOW);
  assert.equal(r.ok, true);
  assert.equal(r.state.deals.find((d) => d.id === r.dealId).stage, "new");
  assert.equal(r.state.threads[0].unread, true);
  assert.equal(r.state.leads[0].agentId, "ag-isla");
  const general = L.submitEnquiry(s, { listingId: null, agentId: "ag-priya", contact: ana, message: "Please appraise my unit.", source: "Appraisal request" }, NOW);
  assert.equal(general.state.leads[0].source, "Appraisal request");
  assert.equal(general.state.leads[0].agentId, "ag-priya");
});

test("pipeline moves update stage, lead status, timeline and listing status", () => {
  const s = seed();
  const deal = s.deals.find((d) => d.listingId === "l-wolseley");
  assert.equal(deal.stage, "offer");
  const moved = L.moveDeal(s, deal.id, "contract", NOW);
  assert.equal(moved.deals.find((d) => d.id === deal.id).stage, "contract");
  assert.equal(moved.listings.find((l) => l.id === "l-wolseley").status, "under-offer");
  const lead = moved.leads.find((l) => l.id === deal.leadId);
  assert.match(lead.timeline[0].text, /Offer to Contract/);
  const settled = L.moveDeal(moved, deal.id, "settled", NOW);
  assert.equal(settled.leads.find((l) => l.id === deal.leadId).status, "won");
  assert.equal(settled.listings.find((l) => l.id === "l-wolseley").status, "sold");
  const back = L.moveDeal(settled, deal.id, "contacted", NOW);
  assert.equal(back.listings.find((l) => l.id === "l-wolseley").status, "live");
  assert.equal(L.moveDeal(s, deal.id, "offer", NOW), s, "same stage is a no-op");
  assert.equal(L.moveDeal(s, "nope", "offer", NOW), s);
});

test("lost and converted leads", () => {
  const s = seed();
  const lead = s.leads.find((l) => l.name === "Hamish Tran");
  const lost = L.markLost(s, lead.id, "Not ready to buy", NOW);
  assert.equal(lost.leads.find((l) => l.id === lead.id).status, "lost");
  assert.ok(lost.deals.filter((d) => d.leadId === lead.id).every((d) => d.lost));
  assert.ok(L.pipelineTotals(lost.deals).value < L.pipelineTotals(s.deals).value);
  const reopened = L.reopenLead(lost, lead.id, NOW);
  assert.equal(reopened.leads.find((l) => l.id === lead.id).status, "active");
  const orphan = s.threads.find((t) => !t.leadId);
  const conv = L.convertThreadToLead(s, orphan.id, NOW);
  const t = conv.threads.find((x) => x.id === orphan.id);
  assert.ok(t.leadId);
  assert.ok(conv.deals.some((d) => d.leadId === t.leadId && d.stage === "new"));
  assert.equal(L.convertThreadToLead(conv, orphan.id, NOW), conv);
  const noted = L.addNote(conv, t.leadId, "  Prefers morning calls ", NOW);
  assert.equal(noted.leads.find((l) => l.id === t.leadId).notes[0].text, "Prefers morning calls");
  assert.equal(L.addNote(noted, t.leadId, "   ", NOW), noted);
});

test("inbox: reply appends, read state toggles", () => {
  const s = seed();
  const thread = s.threads.find((t) => t.unread);
  const read = L.setThreadUnread(s, thread.id, false);
  assert.equal(L.unreadCount(read), L.unreadCount(s) - 1);
  const replied = L.replyToThread(s, thread.id, "Thanks, I will send details today.", NOW);
  const after = replied.threads.find((t) => t.id === thread.id);
  assert.equal(after.messages.at(-1).from, "agent");
  assert.equal(after.unread, false);
});

test("calendar: conflicts, reschedule, cancel and lane layout", () => {
  const s = seed();
  const day = L.addDays(L.startOfDay(NOW), 8);
  const made = L.createEvent(s, { kind: "meeting", title: "Strategy", listingId: null, agentId: "ag-isla", start: L.at(day, 9), minutes: 60, contact: "" });
  assert.equal(made.ok, true);
  const clash = L.createEvent(made.state, { kind: "meeting", title: "Clash", listingId: null, agentId: "ag-isla", start: L.at(day, 9, 30), minutes: 60, contact: "" });
  assert.deepEqual([clash.ok, clash.error], [false, "conflict"]);
  const other = L.createEvent(made.state, { kind: "meeting", title: "Different agent", listingId: null, agentId: "ag-daniel", start: L.at(day, 9, 30), minutes: 60, contact: "" });
  assert.equal(other.ok, true);
  const moved = L.rescheduleEvent(other.state, other.event.id, L.at(day, 14));
  assert.equal(moved.ok, true);
  assert.equal(moved.event.end - moved.event.start, 60 * 60_000);
  const blocked = L.rescheduleEvent(moved.state, moved.event.id, L.at(day, 9));
  assert.equal(blocked.ok, true, "other agent's diary is irrelevant");
  const cancelled = L.cancelEvent(made.state, made.event.id);
  assert.equal(L.createEvent(cancelled, { kind: "meeting", title: "Reuse", listingId: null, agentId: "ag-isla", start: L.at(day, 9), minutes: 30, contact: "" }).ok, true);
  const lanes = L.layoutDay([
    { ...made.event, id: "a", start: L.at(day, 9), end: L.at(day, 10) },
    { ...made.event, id: "b", start: L.at(day, 9, 30), end: L.at(day, 10, 30) },
    { ...made.event, id: "c", start: L.at(day, 12), end: L.at(day, 13) },
  ]);
  assert.deepEqual(lanes.map((x) => [x.lane, x.lanes]), [[0, 2], [1, 2], [0, 1]]);
  assert.equal(L.startOfWeek(NOW) <= NOW && NOW - L.startOfWeek(NOW) < 7 * 86_400_000, true);
});

test("commission estimates and forecasts follow stage probability", () => {
  const s = seed();
  const settings = { rate: 0.02, split: 0.5, gst: true };
  const c = L.commissionFor({ value: 5_000_000, stage: "offer" }, settings);
  assert.equal(c.gross, 100_000);
  assert.equal(c.gst, 10_000);
  assert.equal(c.invoice, 110_000);
  assert.equal(c.agentShare, 50_000);
  assert.equal(c.agencyShare, 50_000);
  assert.equal(c.weighted, 65_000);
  assert.equal(L.commissionFor({ value: 5_000_000, stage: "settled" }, { ...settings, gst: false }).gst, 0);
  const totals = L.pipelineTotals(s.deals);
  assert.ok(totals.weighted > 0 && totals.weighted < totals.value);
  assert.equal(L.stageProbability("new"), 0.1);
  assert.equal(L.stageProbability("settled"), 1);
});

test("agent stats, suburb stats, listing admin and new listings", () => {
  const s = seed();
  const stats = L.agentStats(s);
  assert.equal(stats.length, s.agents.length);
  assert.ok(stats[0].salesValue >= stats[1].salesValue);
  const settledBefore = stats.find((x) => x.agentId === "ag-isla").salesCount;
  const deal = s.deals.find((d) => d.listingId === "l-wolseley");
  const after = L.agentStats(L.moveDeal(s, deal.id, "settled", NOW)).find((x) => x.agentId === "ag-isla");
  assert.equal(after.salesCount, settledBefore + 1);
  const suburbs = L.suburbStats(s.listings);
  assert.ok(suburbs.length >= 8);
  assert.equal(suburbs.reduce((n, x) => n + x.views, 0), s.listings.reduce((n, l) => n + l.views, 0));

  const priced = L.setListingPrice(s, "l-glenmore", 3_500_000);
  assert.equal(priced.listings.find((l) => l.id === "l-glenmore").price, 3_500_000);
  assert.equal(L.setListingPrice(s, "l-glenmore", 5), s);
  assert.equal(L.toggleFeatured(s, "l-enmore").listings.find((l) => l.id === "l-enmore").featured, true);
  assert.equal(L.setListingStatus(s, "l-enmore", "sold").listings.find((l) => l.id === "l-enmore").status, "sold");

  const bad = L.addListing(s, { address: "x", suburb: "", type: "house", beds: 3, baths: 2, cars: 1, price: 10, method: "guide", agentId: "ag-isla", status: "live", description: "" }, NOW);
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.address && bad.errors.suburb && bad.errors.price);
  const good = L.addListing(s, { address: "9 Marine Parade", suburb: "Manly", type: "apartment", beds: 2, baths: 2, cars: 1, price: 2_050_000, method: "guide", agentId: "ag-priya", status: "live", description: "" }, NOW);
  assert.equal(good.ok, true);
  assert.equal(good.listing.slots.length, 2);
  assert.ok(L.searchListings(good.state.listings, { ...L.DEFAULT_FILTERS, query: "marine parade" }).length === 1);
  const draft = L.addListing(s, { address: "9 Marine Parade", suburb: "Manly", type: "house", beds: 4, baths: 2, cars: 2, price: 3_000_000, method: "offers", agentId: "ag-priya", status: "draft", description: "" }, NOW);
  assert.equal(L.searchListings(draft.state.listings, { ...L.DEFAULT_FILTERS, query: "marine parade" }).length, 0, "drafts stay off the public site");
});

test("favourites toggle and track saves; views accumulate", () => {
  const s = seed();
  const saved = L.toggleFavourite(s, "l-cove");
  assert.deepEqual(saved.favourites, ["l-cove"]);
  assert.equal(saved.listings.find((l) => l.id === "l-cove").saves, s.listings.find((l) => l.id === "l-cove").saves + 1);
  assert.deepEqual(L.toggleFavourite(saved, "l-cove").favourites, []);
  const viewed = L.recordView(s, "l-cove");
  assert.equal(viewed.listings.find((l) => l.id === "l-cove").views, s.listings.find((l) => l.id === "l-cove").views + 1);
});
