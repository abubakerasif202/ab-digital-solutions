import { DAY, MINUTE, addDays, at, dateTimeLabel, startOfDay, timeLabel } from "./dates";
import { isPublic, validateContact } from "./search";
import type { AurelState, CalEvent, ContactErrors, ContactInput, Deal, EventKind, Lead, Listing, ListingStatus, ListingType, StageId, Thread } from "./types";

export const STAGES: { id: StageId; label: string; probability: number }[] = [
  { id: "new", label: "New enquiry", probability: 0.1 },
  { id: "contacted", label: "Contacted", probability: 0.25 },
  { id: "inspection", label: "Inspection booked", probability: 0.4 },
  { id: "offer", label: "Offer", probability: 0.65 },
  { id: "contract", label: "Contract", probability: 0.9 },
  { id: "settled", label: "Settled", probability: 1 },
];

export const stageIndex = (s: StageId) => STAGES.findIndex((x) => x.id === s);
export const stageLabel = (s: StageId) => STAGES[stageIndex(s)].label;
export const stageProbability = (s: StageId) => STAGES[stageIndex(s)].probability;

export const OPEN_INSPECTION_MINUTES = 30;
export const PRIVATE_INSPECTION_MINUTES = 45;

export type Failure = { ok: false; error: string; errors?: ContactErrors };

/** Hands out deterministic ids and a final sequence number. */
function counter(state: AurelState) {
  let seq = state.seq;
  return { next: (prefix: string) => `${prefix}-${++seq}`, ref: () => `AUR-${2000 + ++seq}`, seq: () => seq };
}

export const listingById = (s: AurelState, id: string | null) => (id ? s.listings.find((l) => l.id === id) : undefined);
export const agentById = (s: AurelState, id: string) => s.agents.find((a) => a.id === id);
export const leadById = (s: AurelState, id: string | null) => (id ? s.leads.find((l) => l.id === id) : undefined);

/* ---- Calendar conflicts ----------------------------------------------------------------------- */

export function findConflict(events: readonly CalEvent[], agentId: string, start: number, end: number, ignoreId?: string): CalEvent | undefined {
  return events.find((e) => e.status === "scheduled" && e.agentId === agentId && e.id !== ignoreId && e.start < end && start < e.end);
}

export interface SlotView {
  start: number;
  end: number;
  free: boolean;
}

/** Slots the agent has published for a listing, with whether each is still free. Past slots are dropped. */
export function listedSlots(state: AurelState, listing: Listing, now: number): SlotView[] {
  return listing.slots
    .filter((s) => s.start > now)
    .map((s) => ({ start: s.start, end: s.end, free: !findConflict(state.events, listing.agentId, s.start, s.end) }));
}

/** Half-hourly private inspection times between 9:00 am and 5:30 pm on one day. */
export function privateSlots(state: AurelState, listing: Listing, dayStart: number, now: number): SlotView[] {
  const out: SlotView[] = [];
  const day = startOfDay(dayStart);
  for (let m = 9 * 60; m <= 17 * 60 + 30; m += 30) {
    const start = at(day, Math.floor(m / 60), m % 60);
    const end = start + PRIVATE_INSPECTION_MINUTES * MINUTE;
    if (start <= now + 60 * MINUTE) continue;
    out.push({ start, end, free: !findConflict(state.events, listing.agentId, start, end) });
  }
  return out;
}

/* ---- Leads and deals -------------------------------------------------------------------------- */

function addLeadTimeline(lead: Lead, at_: number, text: string): Lead {
  return { ...lead, timeline: [{ at: at_, text }, ...lead.timeline] };
}

function applyStageToListing(listings: Listing[], listingId: string | null, from: StageId, to: StageId): Listing[] {
  if (!listingId) return listings;
  const forward = stageIndex(to) > stageIndex(from);
  return listings.map((l) => {
    if (l.id !== listingId) return l;
    let status: ListingStatus = l.status;
    if (to === "settled") status = "sold";
    else if (stageIndex(to) >= stageIndex("offer") && l.status === "live") status = "under-offer";
    else if (!forward && stageIndex(to) < stageIndex("offer") && (l.status === "under-offer" || l.status === "sold")) status = "live";
    return status === l.status ? l : { ...l, status };
  });
}

export function moveDeal(state: AurelState, dealId: string, stage: StageId, now: number): AurelState {
  const deal = state.deals.find((d) => d.id === dealId);
  if (!deal || deal.stage === stage) return state;
  const from = deal.stage;
  const deals = state.deals.map((d) => (d.id === dealId ? { ...d, stage, updatedAt: now } : d));
  const leads = state.leads.map((l) => {
    if (l.id !== deal.leadId) return l;
    const status = stage === "settled" ? "won" : l.status === "new" || l.status === "won" ? "active" : l.status;
    return { ...addLeadTimeline(l, now, `Moved from ${stageLabel(from)} to ${stageLabel(stage)}`), status } as Lead;
  });
  return { ...state, deals, leads, listings: applyStageToListing(state.listings, deal.listingId, from, stage) };
}

function createLead(state: AurelState, input: ContactInput, ids: ReturnType<typeof counter>, now: number, extra: Partial<Lead> & { source: string; agentId: string }): Lead {
  return {
    id: ids.next("LD"),
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    listingId: null,
    interest: "General enquiry",
    budget: 0,
    status: "new",
    lostReason: "",
    createdAt: now,
    notes: [],
    tasks: [],
    timeline: [],
    ...extra,
  };
}

const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Finds the lead for this email or creates one; makes sure an open deal exists for the listing at least at `stage`. */
function ensureLeadAndDeal(
  state: AurelState,
  ids: ReturnType<typeof counter>,
  input: ContactInput,
  listing: Listing | undefined,
  agentId: string,
  source: string,
  stage: StageId,
  now: number,
  timelineText: string,
) {
  let leads = state.leads;
  let deals = state.deals;
  let lead = leads.find((l) => sameEmail(l.email, input.email) && l.status !== "lost");
  if (!lead) {
    lead = createLead(state, input, ids, now, {
      source,
      agentId,
      listingId: listing?.id ?? null,
      interest: listing ? `Buying: ${listing.suburb}, ${listing.beds} bed ${listing.type}` : "Property appraisal",
      budget: listing?.price ?? 0,
    });
    leads = [addLeadTimeline(lead, now, timelineText), ...leads];
  } else {
    const target = lead;
    leads = leads.map((l) => (l.id === target.id ? addLeadTimeline(l, now, timelineText) : l));
  }
  const leadId = lead.id;
  let deal = deals.find((d) => d.leadId === leadId && !d.lost && d.listingId === (listing?.id ?? null));
  if (!deal) {
    deal = { id: ids.next("DL"), leadId, listingId: listing?.id ?? null, agentId, stage, value: listing?.price ?? 0, createdAt: now, updatedAt: now, lost: false };
    deals = [deal, ...deals];
  } else if (stageIndex(deal.stage) < stageIndex(stage)) {
    const dealId = deal.id;
    deals = deals.map((d) => (d.id === dealId ? { ...d, stage, updatedAt: now } : d));
    deal = { ...deal, stage };
  }
  return { leads, deals, lead: leads.find((l) => l.id === leadId) as Lead, deal };
}

function newThread(ids: ReturnType<typeof counter>, input: ContactInput, listing: Listing | undefined, agentId: string, leadId: string, subject: string, text: string, now: number): Thread {
  return {
    id: ids.next("TH"),
    leadId,
    listingId: listing?.id ?? null,
    agentId,
    name: input.name.trim(),
    email: input.email.trim(),
    subject,
    unread: true,
    updatedAt: now,
    messages: [{ id: ids.next("MSG"), from: "buyer", at: now, text }],
  };
}

/* ---- Inspection booking (the signature workflow) ---------------------------------------------- */

export interface BookingInput {
  listingId: string;
  start: number;
  kind: "open" | "private";
  contact: ContactInput;
  notes: string;
}

export type BookingResult = { ok: true; state: AurelState; ref: string; event: CalEvent; leadId: string; dealId: string; threadId: string } | Failure;

export function bookInspection(state: AurelState, input: BookingInput, now: number): BookingResult {
  const errors = validateContact(input.contact);
  if (Object.keys(errors).length > 0) return { ok: false, error: "invalid", errors };
  const listing = listingById(state, input.listingId);
  if (!listing || !isPublic(listing)) return { ok: false, error: "unavailable" };
  if (!Number.isFinite(input.start) || input.start <= now) return { ok: false, error: "past" };
  const minutes = input.kind === "open" ? OPEN_INSPECTION_MINUTES : PRIVATE_INSPECTION_MINUTES;
  const end = input.start + minutes * MINUTE;
  if (findConflict(state.events, listing.agentId, input.start, end)) return { ok: false, error: "slot-taken" };

  const ids = counter(state);
  const when = dateTimeLabel(input.start);
  const { leads, deals, lead, deal } = ensureLeadAndDeal(state, ids, input.contact, listing, listing.agentId, "Inspection booking", "inspection", now, `Booked ${input.kind === "open" ? "an inspection" : "a private inspection"} of ${listing.address} for ${when}`);
  const ref = ids.ref();
  const event: CalEvent = {
    id: ids.next("EV"),
    kind: input.kind === "open" ? "inspection" : "private",
    title: `${input.kind === "open" ? "Inspection" : "Private inspection"}: ${listing.address}`,
    listingId: listing.id,
    agentId: listing.agentId,
    leadId: lead.id,
    contact: lead.name,
    start: input.start,
    end,
    status: "scheduled",
    ref,
  };
  const text = `Hello, I have booked ${input.kind === "open" ? "an inspection" : "a private inspection"} of ${listing.address} for ${when}.${input.notes.trim() ? ` ${input.notes.trim()}` : ""}`;
  const thread = newThread(ids, input.contact, listing, listing.agentId, lead.id, `Inspection booked: ${listing.address}`, text, now);
  return {
    ok: true,
    ref,
    event,
    leadId: lead.id,
    dealId: deal.id,
    threadId: thread.id,
    state: {
      ...state,
      leads,
      deals,
      events: [event, ...state.events],
      threads: [thread, ...state.threads],
      listings: state.listings.map((l) => (l.id === listing.id ? { ...l, enquiries: l.enquiries + 1 } : l)),
      seq: ids.seq(),
    },
  };
}

export interface EnquiryInput {
  listingId: string | null;
  agentId: string;
  contact: ContactInput;
  message: string;
  source?: string;
}

export type EnquiryResult = { ok: true; state: AurelState; leadId: string; dealId: string; threadId: string } | Failure;

export function submitEnquiry(state: AurelState, input: EnquiryInput, now: number): EnquiryResult {
  const errors: ContactErrors = validateContact(input.contact);
  if (input.message.trim().length < 5) errors.message = "Add a short message so the agent knows how to help.";
  if (Object.keys(errors).length > 0) return { ok: false, error: "invalid", errors };
  const listing = listingById(state, input.listingId);
  if (input.listingId && (!listing || !isPublic(listing))) return { ok: false, error: "unavailable" };
  const agentId = listing?.agentId ?? input.agentId;
  const ids = counter(state);
  const source = input.source ?? "Website enquiry";
  const { leads, deals, lead, deal } = ensureLeadAndDeal(state, ids, input.contact, listing, agentId, source, "new", now, listing ? `Enquired about ${listing.address}` : `${source}: ${input.message.trim().slice(0, 60)}`);
  const subject = listing ? `Enquiry: ${listing.address}` : source;
  const thread = newThread(ids, input.contact, listing, agentId, lead.id, subject, input.message.trim(), now);
  return {
    ok: true,
    leadId: lead.id,
    dealId: deal.id,
    threadId: thread.id,
    state: {
      ...state,
      leads,
      deals,
      threads: [thread, ...state.threads],
      listings: listing ? state.listings.map((l) => (l.id === listing.id ? { ...l, enquiries: l.enquiries + 1 } : l)) : state.listings,
      seq: ids.seq(),
    },
  };
}

/* ---- Favourites and views --------------------------------------------------------------------- */

export function toggleFavourite(state: AurelState, listingId: string): AurelState {
  const has = state.favourites.includes(listingId);
  return {
    ...state,
    favourites: has ? state.favourites.filter((id) => id !== listingId) : [...state.favourites, listingId],
    listings: state.listings.map((l) => (l.id === listingId ? { ...l, saves: Math.max(0, l.saves + (has ? -1 : 1)) } : l)),
  };
}

export function recordView(state: AurelState, listingId: string): AurelState {
  return {
    ...state,
    listings: state.listings.map((l) => {
      if (l.id !== listingId) return l;
      const weekly = [...l.weekly];
      weekly[weekly.length - 1] += 1;
      return { ...l, views: l.views + 1, weekly };
    }),
  };
}

/* ---- Leads: notes, tasks, status -------------------------------------------------------------- */

const patchLead = (state: AurelState, id: string, fn: (l: Lead) => Lead): AurelState => ({ ...state, leads: state.leads.map((l) => (l.id === id ? fn(l) : l)) });

export function addNote(state: AurelState, leadId: string, text: string, now: number): AurelState {
  const clean = text.trim();
  if (!clean) return state;
  const ids = counter(state);
  const noteId = ids.next("NT");
  const author = agentById(state, leadById(state, leadId)?.agentId ?? "")?.name ?? "Agent";
  return { ...patchLead(state, leadId, (l) => ({ ...addLeadTimeline(l, now, "Note added"), notes: [{ id: noteId, at: now, text: clean, author }, ...l.notes] })), seq: ids.seq() };
}

export function addTask(state: AurelState, leadId: string, text: string, due: number): AurelState {
  const clean = text.trim();
  if (!clean) return state;
  const ids = counter(state);
  const taskId = ids.next("TK");
  return { ...patchLead(state, leadId, (l) => ({ ...l, tasks: [...l.tasks, { id: taskId, text: clean, due, done: false }] })), seq: ids.seq() };
}

export function toggleTask(state: AurelState, leadId: string, taskId: string): AurelState {
  return patchLead(state, leadId, (l) => ({ ...l, tasks: l.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)) }));
}

export function markLost(state: AurelState, leadId: string, reason: string, now: number): AurelState {
  const next = patchLead(state, leadId, (l) => ({ ...addLeadTimeline(l, now, `Marked lost: ${reason}`), status: "lost", lostReason: reason }));
  return { ...next, deals: next.deals.map((d) => (d.leadId === leadId && d.stage !== "settled" ? { ...d, lost: true, updatedAt: now } : d)) };
}

export function reopenLead(state: AurelState, leadId: string, now: number): AurelState {
  const next = patchLead(state, leadId, (l) => ({ ...addLeadTimeline(l, now, "Reopened"), status: "active", lostReason: "" }));
  return { ...next, deals: next.deals.map((d) => (d.leadId === leadId && d.lost ? { ...d, lost: false, updatedAt: now } : d)) };
}

/** Gives a lead with no open deal one, at the first stage. */
export function convertLeadToDeal(state: AurelState, leadId: string, now: number): AurelState {
  const lead = leadById(state, leadId);
  if (!lead || state.deals.some((d) => d.leadId === leadId && !d.lost)) return state;
  const ids = counter(state);
  const listing = listingById(state, lead.listingId);
  const deal: Deal = { id: ids.next("DL"), leadId, listingId: lead.listingId, agentId: lead.agentId, stage: "new", value: listing?.price ?? lead.budget, createdAt: now, updatedAt: now, lost: false };
  const next = patchLead(state, leadId, (l) => addLeadTimeline({ ...l, status: l.status === "lost" ? "active" : l.status }, now, "Converted to a pipeline deal"));
  return { ...next, deals: [deal, ...next.deals], seq: ids.seq() };
}

/* ---- Inbox ------------------------------------------------------------------------------------ */

export function setThreadUnread(state: AurelState, threadId: string, unread: boolean): AurelState {
  return { ...state, threads: state.threads.map((t) => (t.id === threadId && t.unread !== unread ? { ...t, unread } : t)) };
}

export function replyToThread(state: AurelState, threadId: string, text: string, now: number): AurelState {
  const clean = text.trim();
  if (!clean) return state;
  const ids = counter(state);
  const id = ids.next("MSG");
  const thread = state.threads.find((t) => t.id === threadId);
  const next: AurelState = {
    ...state,
    threads: state.threads.map((t) => (t.id === threadId ? { ...t, unread: false, updatedAt: now, messages: [...t.messages, { id, from: "agent", at: now, text: clean }] } : t)),
    seq: ids.seq(),
  };
  return thread?.leadId ? patchLead(next, thread.leadId, (l) => addLeadTimeline(l, now, "Replied by email")) : next;
}

export function convertThreadToLead(state: AurelState, threadId: string, now: number): AurelState {
  const thread = state.threads.find((t) => t.id === threadId);
  if (!thread || thread.leadId) return state;
  const ids = counter(state);
  const listing = listingById(state, thread.listingId);
  const existing = state.leads.find((l) => sameEmail(l.email, thread.email));
  let leads = state.leads;
  let deals = state.deals;
  let leadId = existing?.id ?? "";
  if (!existing) {
    const lead = addLeadTimeline(
      createLead(state, { name: thread.name, email: thread.email, phone: "", }, ids, now, { source: "Enquiry inbox", agentId: thread.agentId, listingId: thread.listingId, interest: listing ? `Buying: ${listing.suburb}` : "General enquiry", budget: listing?.price ?? 0 }),
      now,
      "Converted from the enquiry inbox",
    );
    leadId = lead.id;
    leads = [lead, ...leads];
  }
  if (!deals.some((d) => d.leadId === leadId && !d.lost)) {
    deals = [{ id: ids.next("DL"), leadId, listingId: thread.listingId, agentId: thread.agentId, stage: "new", value: listing?.price ?? 0, createdAt: now, updatedAt: now, lost: false }, ...deals];
  }
  return { ...state, leads, deals, threads: state.threads.map((t) => (t.id === threadId ? { ...t, leadId } : t)), seq: ids.seq() };
}

/* ---- Calendar --------------------------------------------------------------------------------- */

export interface EventInput {
  kind: EventKind;
  title: string;
  listingId: string | null;
  agentId: string;
  start: number;
  minutes: number;
  contact: string;
}

export type EventResult = { ok: true; state: AurelState; event: CalEvent } | Failure;

export function createEvent(state: AurelState, input: EventInput): EventResult {
  if (input.title.trim().length < 2) return { ok: false, error: "title" };
  if (!Number.isFinite(input.start) || input.minutes < 15) return { ok: false, error: "time" };
  const end = input.start + input.minutes * MINUTE;
  if (findConflict(state.events, input.agentId, input.start, end)) return { ok: false, error: "conflict" };
  const ids = counter(state);
  const event: CalEvent = { id: ids.next("EV"), kind: input.kind, title: input.title.trim(), listingId: input.listingId, agentId: input.agentId, leadId: null, contact: input.contact.trim(), start: input.start, end, status: "scheduled", ref: ids.ref() };
  return { ok: true, event, state: { ...state, events: [event, ...state.events], seq: ids.seq() } };
}

export function rescheduleEvent(state: AurelState, eventId: string, start: number): EventResult {
  const event = state.events.find((e) => e.id === eventId);
  if (!event || event.status === "cancelled") return { ok: false, error: "missing" };
  const moved = { ...event, start, end: start + (event.end - event.start) };
  if (findConflict(state.events, event.agentId, moved.start, moved.end, eventId)) return { ok: false, error: "conflict" };
  return { ok: true, event: moved, state: { ...state, events: state.events.map((e) => (e.id === eventId ? moved : e)) } };
}

export function cancelEvent(state: AurelState, eventId: string): AurelState {
  return { ...state, events: state.events.map((e) => (e.id === eventId ? { ...e, status: "cancelled" } : e)) };
}

/** Side-by-side lanes for overlapping events within one day column. */
export function layoutDay(events: readonly CalEvent[]): { event: CalEvent; lane: number; lanes: number }[] {
  const sorted = [...events].sort((a, b) => a.start - b.start || a.end - b.end);
  const placed: { event: CalEvent; lane: number; group: number }[] = [];
  let groupEnd = -1;
  let group = -1;
  const laneEnds: number[] = [];
  for (const event of sorted) {
    if (event.start >= groupEnd) {
      group += 1;
      laneEnds.length = 0;
    }
    let lane = laneEnds.findIndex((end) => end <= event.start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = event.end;
    groupEnd = Math.max(groupEnd, event.end);
    placed.push({ event, lane, group });
  }
  return placed.map((p) => ({ event: p.event, lane: p.lane, lanes: Math.max(...placed.filter((q) => q.group === p.group).map((q) => q.lane)) + 1 }));
}

/* ---- Listings --------------------------------------------------------------------------------- */

export const setListingStatus = (state: AurelState, id: string, status: ListingStatus): AurelState => ({ ...state, listings: state.listings.map((l) => (l.id === id ? { ...l, status } : l)) });
export const toggleFeatured = (state: AurelState, id: string): AurelState => ({ ...state, listings: state.listings.map((l) => (l.id === id ? { ...l, featured: !l.featured } : l)) });

export function setListingPrice(state: AurelState, id: string, price: number): AurelState {
  if (!Number.isFinite(price) || price < 100_000) return state;
  const rounded = Math.round(price);
  const deals = state.deals.map((d) => (d.listingId === id && d.stage !== "settled" && !d.lost && stageIndex(d.stage) < stageIndex("offer") ? { ...d, value: rounded } : d));
  return { ...state, deals, listings: state.listings.map((l) => (l.id === id ? { ...l, price: rounded } : l)) };
}

export interface NewListingInput {
  address: string;
  suburb: string;
  type: ListingType;
  beds: number;
  baths: number;
  cars: number;
  price: number;
  method: "auction" | "guide" | "offers";
  agentId: string;
  status: ListingStatus;
  description: string;
}

export type NewListingResult = { ok: true; state: AurelState; listing: Listing } | { ok: false; errors: Record<string, string> };

export function addListing(state: AurelState, input: NewListingInput, now: number): NewListingResult {
  const errors: Record<string, string> = {};
  if (input.address.trim().length < 5) errors.address = "Enter a street address.";
  if (input.suburb.trim().length < 3) errors.suburb = "Enter the suburb.";
  if (!Number.isFinite(input.price) || input.price < 100_000) errors.price = "Enter a price of at least $100,000.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const ids = counter(state);
  const id = ids.next("l");
  const n = ids.seq();
  const styleByType = { house: "modern", apartment: "tower", penthouse: "tower", terrace: "terrace", waterfront: "waterfront" } as const;
  const tower = input.type === "apartment" || input.type === "penthouse";
  const draft: Listing = {
    id,
    address: input.address.trim(),
    suburb: input.suburb.trim(),
    type: input.type,
    beds: input.beds,
    baths: input.baths,
    cars: input.cars,
    land: tower ? 0 : 420,
    area: tower ? 96 + input.beds * 26 : 180 + input.beds * 48,
    price: Math.round(input.price),
    method: input.method,
    auctionAt: null,
    status: input.status,
    featured: false,
    agentId: input.agentId,
    listedAt: now,
    headline: `${input.beds} bedroom ${input.type} in ${input.suburb.trim()}`,
    description: input.description.trim() || `A considered ${input.type} in ${input.suburb.trim()} with generous light, flowing living space and a quiet street address.`,
    features: ["Open-plan living", "Stone kitchen", "Ducted air conditioning", "Secure parking"],
    highlights: ["New to market"],
    art: {
      style: styleByType[input.type],
      sky: (["dusk", "dawn", "day", "night"] as const)[n % 4],
      hue: (n * 47) % 360,
      seed: n,
      outlook: tower ? "city" : input.type === "waterfront" ? "harbour" : "garden",
      shots: tower ? ["exterior", "living", "kitchen", "bedroom", "view"] : ["exterior", "living", "kitchen", "bedroom", "garden"],
    },
    slots: [],
    views: 0,
    saves: 0,
    enquiries: 0,
    weekly: [0, 0, 0, 0, 0, 0, 0, 0],
  };
  // Publish two open-inspection times at the first free mornings.
  const slots: Listing["slots"] = [];
  let probeDay = addDays(startOfDay(now), 1);
  const events = state.events;
  for (let guard = 0; guard < 14 && slots.length < 2; guard += 1) {
    const start = at(probeDay, slots.length === 0 ? 10 : 11, 30);
    const end = start + OPEN_INSPECTION_MINUTES * MINUTE;
    if (!findConflict(events, input.agentId, start, end)) slots.push({ id: `${id}-s${slots.length + 1}`, start, end });
    probeDay = addDays(probeDay, slots.length === 0 ? 1 : 2);
  }
  const listing = { ...draft, slots };
  return { ok: true, listing, state: { ...state, listings: [listing, ...state.listings], seq: ids.seq() } };
}

/* ---- Money: commission and pipeline ----------------------------------------------------------- */

export const GST_RATE = 0.1;

export interface Commission {
  gross: number;
  gst: number;
  invoice: number;
  agentShare: number;
  agencyShare: number;
  weighted: number;
}

export function commissionFor(deal: Pick<Deal, "value" | "stage">, settings: AurelState["settings"]): Commission {
  const gross = deal.value * settings.rate;
  const gst = settings.gst ? gross * GST_RATE : 0;
  const agentShare = gross * settings.split;
  return { gross, gst, invoice: gross + gst, agentShare, agencyShare: gross - agentShare, weighted: gross * stageProbability(deal.stage) };
}

export const openDeals = (state: AurelState) => state.deals.filter((d) => !d.lost);

export function pipelineTotals(deals: readonly Deal[]) {
  const live = deals.filter((d) => !d.lost);
  return {
    count: live.length,
    value: live.reduce((sum, d) => sum + d.value, 0),
    weighted: live.reduce((sum, d) => sum + d.value * stageProbability(d.stage), 0),
  };
}

export interface AgentStats {
  agentId: string;
  leads: number;
  deals: number;
  settled: number;
  conversion: number;
  pipeline: number;
  weighted: number;
  salesCount: number;
  salesValue: number;
  appraisals: number;
  commission: number;
}

export function agentStats(state: AurelState): AgentStats[] {
  return state.agents
    .map((a) => {
      const deals = state.deals.filter((d) => d.agentId === a.id);
      const live = deals.filter((d) => !d.lost);
      const settled = live.filter((d) => d.stage === "settled");
      const open = live.filter((d) => d.stage !== "settled");
      const settledValue = settled.reduce((s, d) => s + d.value, 0);
      return {
        agentId: a.id,
        leads: state.leads.filter((l) => l.agentId === a.id).length,
        deals: deals.length,
        settled: settled.length,
        conversion: deals.length === 0 ? 0 : settled.length / deals.length,
        pipeline: open.reduce((s, d) => s + d.value, 0),
        weighted: open.reduce((s, d) => s + d.value * stageProbability(d.stage), 0),
        salesCount: a.salesCount + settled.length,
        salesValue: a.salesValue + settledValue,
        appraisals: a.appraisals,
        commission: (a.salesValue + settledValue) * state.settings.rate * state.settings.split,
      };
    })
    .sort((x, y) => y.salesValue - x.salesValue);
}

export interface SuburbStats {
  suburb: string;
  listings: number;
  views: number;
  saves: number;
  enquiries: number;
}

export function suburbStats(listings: readonly Listing[]): SuburbStats[] {
  const map = new Map<string, SuburbStats>();
  for (const l of listings) {
    const row = map.get(l.suburb) ?? { suburb: l.suburb, listings: 0, views: 0, saves: 0, enquiries: 0 };
    row.listings += 1;
    row.views += l.views;
    row.saves += l.saves;
    row.enquiries += l.enquiries;
    map.set(l.suburb, row);
  }
  return [...map.values()].sort((a, b) => b.views - a.views);
}

export const daysOnMarket = (l: Listing, now: number) => Math.max(0, Math.floor((now - l.listedAt) / DAY));
export const unreadCount = (state: AurelState) => state.threads.filter((t) => t.unread).length;
export const slotLabel = (start: number) => dateTimeLabel(start);
export const timeRange = (start: number, end: number) => `${timeLabel(start)} to ${timeLabel(end)}`;
