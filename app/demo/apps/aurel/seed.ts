import { AGENTS, LISTING_DEFS, shotsFor } from "./data";
import { DAY, HOUR, MINUTE, addDays, at, startOfDay } from "./dates";
import { findConflict } from "./crm";
import type { AurelState, CalEvent, Deal, Lead, Listing, StageId, Thread } from "./types";

interface LeadDef {
  name: string;
  phone: string;
  source: string;
  listing: string | null;
  agent?: string;
  interest: string;
  budget: number;
  stage: StageId;
  daysAgo: number;
  lost?: string;
  note?: string;
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, ".");

const LEADS: LeadDef[] = [
  { name: "Charlotte Aubrey", phone: "0400 555 101", source: "Inspection booking", listing: "l-wolseley", interest: "Buying: Mosman, 4+ bed house", budget: 7_200_000, stage: "offer", daysAgo: 12, note: "Pre-approved. Strong interest in the pool wing; wants a builder's report before offering." },
  { name: "Hamish Tran", phone: "0400 555 102", source: "Website enquiry", listing: "l-cove", interest: "Buying: waterfront, deep water", budget: 14_500_000, stage: "contacted", daysAgo: 8 },
  { name: "Eleni Papadakis", phone: "0400 555 103", source: "Inspection booking", listing: "l-cross", interest: "Buying: penthouse, Eastern Suburbs", budget: 10_000_000, stage: "inspection", daysAgo: 5 },
  { name: "Jonas Lindqvist", phone: "0400 555 104", source: "Referral", listing: "l-glenmore", interest: "Buying: Paddington terrace", budget: 3_400_000, stage: "contract", daysAgo: 24, note: "Exchanged contracts with a 10% deposit; finance approval due Friday." },
  { name: "Mei Sato", phone: "0400 555 105", source: "Website enquiry", listing: "l-campbell", interest: "Buying: Bondi apartment", budget: 2_200_000, stage: "new", daysAgo: 1 },
  { name: "Oliver Brandt", phone: "0400 555 106", source: "Inspection booking", listing: "l-headland", interest: "Buying: Manly, ocean aspect", budget: 5_600_000, stage: "offer", daysAgo: 10 },
  { name: "Fatima Haddad", phone: "0400 555 107", source: "Portal enquiry", listing: "l-beattie", interest: "Buying: Balmain cottage", budget: 4_300_000, stage: "inspection", daysAgo: 6 },
  { name: "Callum Reid", phone: "0400 555 108", source: "Website enquiry", listing: "l-foveaux", interest: "Buying: Surry Hills loft", budget: 1_350_000, stage: "contacted", daysAgo: 3 },
  { name: "Anika Joshi", phone: "0400 555 109", source: "Website enquiry", listing: "l-kenilworth", interest: "Buying: Lane Cove family home", budget: 4_000_000, stage: "new", daysAgo: 0 },
  { name: "Sebastian Moreau", phone: "0400 555 110", source: "Referral", listing: "l-gladswood", interest: "Buying: waterfront point", budget: 11_800_000, stage: "contract", daysAgo: 30 },
  { name: "Grace Holloway", phone: "0400 555 111", source: "Open home", listing: "l-esplanade", interest: "Buying: Manly apartment", budget: 2_700_000, stage: "settled", daysAgo: 48 },
  { name: "Tessa Whitfield", phone: "0400 555 112", source: "Inspection booking", listing: "l-enmore", interest: "Buying: Newtown terrace", budget: 2_550_000, stage: "inspection", daysAgo: 4 },
  { name: "Noah Castellano", phone: "0400 555 113", source: "Portal enquiry", listing: "l-bourke", interest: "Buying: city penthouse", budget: 4_100_000, stage: "contacted", daysAgo: 7 },
  { name: "Yara Nasser", phone: "0400 555 114", source: "Website enquiry", listing: "l-ramsgate", interest: "Buying: Bondi apartment", budget: 1_500_000, stage: "contacted", daysAgo: 15, lost: "Bought elsewhere" },
];

const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

function weeklyViews(total: number, seed: number): number[] {
  const next = rng(seed + 7);
  const weights = [0.07, 0.09, 0.1, 0.12, 0.14, 0.15, 0.16, 0.17].map((w) => w * (0.85 + next() * 0.3));
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => Math.round((w / sum) * total));
}

export function buildSeed(now: number): AurelState {
  const today = startOfDay(now);
  let seq = 0;
  const nextId = (p: string) => `${p}-${++seq}`;
  const events: CalEvent[] = [];
  const addEvent = (e: Omit<CalEvent, "id" | "ref" | "status" | "leadId" | "contact"> & Partial<Pick<CalEvent, "leadId" | "contact">>) => {
    events.push({ leadId: null, contact: "", ...e, id: nextId("EV"), ref: `AUR-${2000 + ++seq}`, status: "scheduled" });
  };

  // Fixed agent diary entries first (auctions, appraisals, meetings) so listed slots avoid them.
  for (const def of LISTING_DEFS) {
    if (def.auctionIn !== undefined) {
      const start = at(addDays(today, def.auctionIn), 11, 0);
      addEvent({ kind: "auction", title: `Auction: ${def.address}`, listingId: def.id, agentId: def.agentId, start, end: start + 45 * MINUTE });
    }
  }
  const diary: [string, string, string, number, number, number][] = [
    ["ag-isla", "Appraisal: Cremorne Point terrace", "appraisal", 2, 9, 60],
    ["ag-daniel", "Appraisal: Darlinghurst loft", "appraisal", 1, 14, 60],
    ["ag-priya", "Vendor catch-up: Bondi block", "meeting", 3, 15, 45],
    ["ag-marcus", "Appraisal: Hunters Hill cottage", "appraisal", 2, 13, 60],
    ["ag-isla", "Vendor review: Wolseley Crescent", "meeting", 4, 16, 45],
    ["ag-daniel", "Photography brief: Foveaux Street", "meeting", 5, 10, 60],
  ];
  for (const [agentId, title, kind, day, hour, minutes] of diary) {
    const start = at(addDays(today, day), hour, 0);
    addEvent({ kind: kind as CalEvent["kind"], title, listingId: null, agentId, start, end: start + minutes * MINUTE });
  }

  // Published open-inspection slots for each public listing.
  const listings: Listing[] = LISTING_DEFS.map((def, i) => {
    const slots: Listing["slots"] = [];
    if (def.status === "live" || def.status === "under-offer") {
      const offsets = [1 + (i % 3), 3 + (i % 4), 6 + (i % 2)];
      offsets.forEach((offset, n) => {
        let hour = 9 + ((i * 2 + n * 3) % 8);
        let start = at(addDays(today, offset), hour, n === 1 ? 30 : 0);
        let guard = 0;
        while (findConflict(events, def.agentId, start, start + 30 * MINUTE) && guard < 8) {
          hour += 1;
          start = at(addDays(today, offset), hour, n === 1 ? 30 : 0);
          guard += 1;
        }
        const slot = { id: `${def.id}-s${n + 1}`, start, end: start + 30 * MINUTE };
        slots.push(slot);
        // Reserve the time in a scratch list so other listings of this agent do not collide.
        events.push({ id: `hold-${def.id}-${n}`, kind: "inspection", title: "hold", listingId: def.id, agentId: def.agentId, leadId: null, contact: "", start, end: slot.end, status: "scheduled", ref: "" });
      });
    }
    return {
      id: def.id,
      address: def.address,
      suburb: def.suburb,
      type: def.type,
      beds: def.beds,
      baths: def.baths,
      cars: def.cars,
      land: def.land,
      area: def.area,
      price: def.price,
      method: def.method,
      auctionAt: def.auctionIn !== undefined ? at(addDays(today, def.auctionIn), 11, 0) : null,
      status: def.status,
      featured: def.featured,
      agentId: def.agentId,
      listedAt: now - def.daysAgo * DAY,
      headline: def.headline,
      description: def.description,
      features: def.features,
      highlights: def.highlights,
      art: { ...def.art, shots: shotsFor(def.type) },
      slots,
      views: def.views,
      saves: Math.round(def.views * 0.06),
      enquiries: 0,
      weekly: weeklyViews(def.views, def.art.seed),
    };
  });

  // Replace the temporary holds: keep only real events, then mark the first slot of some listings as taken.
  const realEvents = events.filter((e) => !e.id.startsWith("hold-"));
  events.length = 0;
  events.push(...realEvents);

  const leads: Lead[] = [];
  const deals: Deal[] = [];
  const threads: Thread[] = [];

  LEADS.forEach((def, i) => {
    const listing = listings.find((l) => l.id === def.listing) ?? null;
    const agentId = listing?.agentId ?? def.agent ?? AGENTS[0].id;
    const createdAt = now - def.daysAgo * DAY - (i % 5) * HOUR;
    const id = nextId("LD");
    const email = `${slug(def.name)}@example.com.au`.replace(/\.@/, "@");
    leads.push({
      id,
      name: def.name,
      email,
      phone: def.phone,
      source: def.source,
      listingId: listing?.id ?? null,
      agentId,
      interest: def.interest,
      budget: def.budget,
      status: def.lost ? "lost" : def.stage === "settled" ? "won" : def.stage === "new" ? "new" : "active",
      lostReason: def.lost ?? "",
      createdAt,
      notes: def.note ? [{ id: nextId("NT"), at: createdAt + 3 * HOUR, text: def.note, author: AGENTS.find((a) => a.id === agentId)?.name ?? "Agent" }] : [],
      tasks: def.stage === "new" ? [{ id: nextId("TK"), text: "Call to introduce and qualify", due: now + 4 * HOUR, done: false }] : [{ id: nextId("TK"), text: "Send comparable sales summary", due: now + DAY, done: i % 3 === 0 }],
      timeline: [
        { at: createdAt, text: `${def.source} for ${listing?.address ?? "an appraisal"}` },
      ],
    });
    deals.push({ id: nextId("DL"), leadId: id, listingId: listing?.id ?? null, agentId, stage: def.stage, value: listing?.price ?? def.budget, createdAt, updatedAt: createdAt + DAY, lost: Boolean(def.lost) });
    if (listing) listing.enquiries += 1;

    const unread = [4, 8, 2, 12].includes(i);
    threads.push({
      id: nextId("TH"),
      leadId: id,
      listingId: listing?.id ?? null,
      agentId,
      name: def.name,
      email,
      subject: `Enquiry: ${listing?.address ?? "property appraisal"}`,
      unread,
      updatedAt: createdAt + (unread ? 0 : 2 * HOUR),
      messages: [
        { id: nextId("MSG"), from: "buyer", at: createdAt, text: `Hello, I'm interested in ${listing?.address ?? "an appraisal"}. Could you send the floor plan and let me know about upcoming inspection times?` },
        ...(unread ? [] : [{ id: nextId("MSG"), from: "agent" as const, at: createdAt + 2 * HOUR, text: "Thanks for getting in touch. I've emailed the floor plan and the next inspection times are listed on the property page." }]),
      ],
    });
  });

  // Two enquiries that are not yet leads.
  const orphans: [string, string, string | null, string][] = [
    ["Imogen Park", "ag-daniel", "l-oceanst", "Is the courtyard garden north-facing, and are pets permitted?"],
    ["Lachlan Ford", "ag-marcus", null, "I'd like an appraisal of my Hunters Hill home before we list in the new year."],
  ];
  orphans.forEach(([name, agentId, listingId, text], i) => {
    threads.push({
      id: nextId("TH"),
      leadId: null,
      listingId,
      agentId,
      name,
      email: `${slug(name)}@example.com.au`,
      subject: listingId ? `Enquiry: ${listings.find((l) => l.id === listingId)?.address}` : "Appraisal request",
      unread: true,
      updatedAt: now - (i + 1) * 40 * MINUTE,
      messages: [{ id: nextId("MSG"), from: "buyer", at: now - (i + 1) * 40 * MINUTE, text }],
    });
  });
  threads.sort((a, b) => b.updatedAt - a.updatedAt);

  // Booked inspections already in the diary, and a few listed slots that other buyers have taken.
  const booked: [string, string, number][] = [
    ["Eleni Papadakis", "l-cross", 0], ["Fatima Haddad", "l-beattie", 0], ["Tessa Whitfield", "l-enmore", 0], ["Charlotte Aubrey", "l-wolseley", 1], ["Oliver Brandt", "l-headland", 0],
  ];
  for (const [name, listingId, slotIndex] of booked) {
    const listing = listings.find((l) => l.id === listingId);
    const lead = leads.find((l) => l.name === name);
    const slot = listing?.slots[slotIndex];
    if (!listing || !slot) continue;
    addEvent({ kind: "inspection", title: `Inspection: ${listing.address}`, listingId, agentId: listing.agentId, start: slot.start, end: slot.end, leadId: lead?.id ?? null, contact: name });
  }

  return {
    listings,
    agents: AGENTS,
    favourites: [],
    leads,
    deals,
    events,
    threads,
    settings: { rate: 0.0175, split: 0.5, gst: true },
    seq,
  };
}
