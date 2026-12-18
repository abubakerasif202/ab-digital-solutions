/** Plain-JSON state for the AUREL demo. Everything here is persisted to localStorage by the store. */

export type ListingType = "house" | "apartment" | "penthouse" | "terrace" | "waterfront";
export type ListingStatus = "draft" | "live" | "under-offer" | "sold";
export type SaleMethod = "auction" | "guide" | "offers";
export type ArtStyle = "modern" | "heritage" | "tower" | "waterfront" | "terrace";
export type SkyTone = "dusk" | "dawn" | "day" | "night";
export type ShotKind = "exterior" | "living" | "kitchen" | "bedroom" | "bathroom" | "view" | "garden" | "aerial";
export type OutlookKind = "harbour" | "city" | "garden" | "ocean";

export interface ArtParams {
  style: ArtStyle;
  sky: SkyTone;
  /** 0-360 hue nudge that gives each listing its own wall and stone tone. */
  hue: number;
  seed: number;
  outlook: OutlookKind;
  shots: ShotKind[];
}

export interface Slot {
  id: string;
  start: number;
  end: number;
}

export interface Listing {
  id: string;
  address: string;
  suburb: string;
  type: ListingType;
  beds: number;
  baths: number;
  cars: number;
  /** Land in m2 (0 for apartments). */
  land: number;
  /** Internal area in m2. */
  area: number;
  price: number;
  method: SaleMethod;
  auctionAt: number | null;
  status: ListingStatus;
  featured: boolean;
  agentId: string;
  listedAt: number;
  headline: string;
  description: string;
  features: string[];
  highlights: string[];
  art: ArtParams;
  slots: Slot[];
  views: number;
  saves: number;
  enquiries: number;
  /** Views per week for the last 8 weeks, oldest first. */
  weekly: number[];
}

export interface Agent {
  id: string;
  name: string;
  initials: string;
  role: string;
  phone: string;
  email: string;
  colour: string;
  bio: string;
  suburbs: string[];
  salesCount: number;
  salesValue: number;
  appraisals: number;
  /** Sales value by month, oldest first (last 6 months). */
  monthly: number[];
}

export type StageId = "new" | "contacted" | "inspection" | "offer" | "contract" | "settled";

export interface Note {
  id: string;
  at: number;
  text: string;
  author: string;
}

export interface Task {
  id: string;
  text: string;
  due: number;
  done: boolean;
}

export interface TimelineEntry {
  at: number;
  text: string;
}

export type LeadStatus = "new" | "active" | "won" | "lost";

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: string;
  listingId: string | null;
  agentId: string;
  interest: string;
  budget: number;
  status: LeadStatus;
  lostReason: string;
  createdAt: number;
  notes: Note[];
  tasks: Task[];
  timeline: TimelineEntry[];
}

export interface Deal {
  id: string;
  leadId: string;
  listingId: string | null;
  agentId: string;
  stage: StageId;
  value: number;
  createdAt: number;
  updatedAt: number;
  lost: boolean;
}

export type EventKind = "inspection" | "private" | "appraisal" | "meeting" | "auction";
export type EventStatus = "scheduled" | "cancelled";

export interface CalEvent {
  id: string;
  kind: EventKind;
  title: string;
  listingId: string | null;
  agentId: string;
  leadId: string | null;
  contact: string;
  start: number;
  end: number;
  status: EventStatus;
  ref: string;
}

export interface ThreadMessage {
  id: string;
  from: "buyer" | "agent";
  at: number;
  text: string;
}

export interface Thread {
  id: string;
  leadId: string | null;
  listingId: string | null;
  agentId: string;
  name: string;
  email: string;
  subject: string;
  unread: boolean;
  updatedAt: number;
  messages: ThreadMessage[];
}

export interface Settings {
  /** Commission rate as a fraction of sale price (0.0175 = 1.75%). */
  rate: number;
  /** Agent's share of the commission excluding GST. */
  split: number;
  gst: boolean;
}

export interface AurelState {
  listings: Listing[];
  agents: Agent[];
  favourites: string[];
  leads: Lead[];
  deals: Deal[];
  events: CalEvent[];
  threads: Thread[];
  settings: Settings;
  /** Running counter for deterministic ids and booking references. */
  seq: number;
}

export interface ContactInput {
  name: string;
  email: string;
  phone: string;
}

export type ContactErrors = Partial<Record<keyof ContactInput | "message" | "slot", string>>;
