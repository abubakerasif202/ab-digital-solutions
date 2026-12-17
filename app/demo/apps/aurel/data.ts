import type { Agent, ArtParams, ListingStatus, ListingType, SaleMethod, ShotKind } from "./types";

export const AGENTS: Agent[] = [
  {
    id: "ag-isla",
    name: "Isla Marchetti",
    initials: "IM",
    role: "Principal, Lower North Shore",
    phone: "02 5550 0141",
    email: "isla.marchetti@example.com.au",
    colour: "#A98C58",
    bio: "Isla leads AUREL's harbourside portfolio and has sold architect-designed homes across Mosman, Vaucluse and Double Bay for fifteen years.",
    suburbs: ["Mosman", "Vaucluse", "Double Bay"],
    salesCount: 14,
    salesValue: 61_400_000,
    appraisals: 38,
    monthly: [6.2, 9.8, 7.4, 12.1, 10.6, 15.3].map((n) => n * 1_000_000),
  },
  {
    id: "ag-daniel",
    name: "Daniel Whitcombe",
    initials: "DW",
    role: "Senior Sales Director, Inner West and City",
    phone: "02 5550 0162",
    email: "daniel.whitcombe@example.com.au",
    colour: "#4A6A8A",
    bio: "Daniel specialises in terraces and warehouse conversions, with a quiet reputation for off-market results in Paddington, Balmain and Surry Hills.",
    suburbs: ["Paddington", "Balmain", "Surry Hills", "Newtown"],
    salesCount: 19,
    salesValue: 52_800_000,
    appraisals: 44,
    monthly: [7.1, 6.4, 9.2, 8.8, 10.9, 10.4].map((n) => n * 1_000_000),
  },
  {
    id: "ag-priya",
    name: "Priya Raman",
    initials: "PR",
    role: "Sales Director, Eastern Beaches",
    phone: "02 5550 0187",
    email: "priya.raman@example.com.au",
    colour: "#5E7F68",
    bio: "Priya works with first-time luxury buyers and downsizers along the coast, from Bondi apartments to Manly headland homes.",
    suburbs: ["Bondi", "Manly"],
    salesCount: 17,
    salesValue: 38_900_000,
    appraisals: 41,
    monthly: [4.9, 5.6, 8.1, 6.3, 7.7, 6.3].map((n) => n * 1_000_000),
  },
  {
    id: "ag-marcus",
    name: "Marcus Ellery",
    initials: "ME",
    role: "Sales Associate, Lane Cove and Balmain",
    phone: "02 5550 0119",
    email: "marcus.ellery@example.com.au",
    colour: "#B0654A",
    bio: "Marcus pairs careful presentation with patient negotiation, and is the first call for families upsizing within the Lane Cove valley.",
    suburbs: ["Lane Cove", "Balmain"],
    salesCount: 11,
    salesValue: 27_300_000,
    appraisals: 29,
    monthly: [3.2, 4.8, 4.1, 5.9, 4.4, 4.9].map((n) => n * 1_000_000),
  },
];

const HOUSE_SHOTS: ShotKind[] = ["exterior", "living", "kitchen", "bedroom", "garden", "view"];
const FLAT_SHOTS: ShotKind[] = ["exterior", "living", "kitchen", "bedroom", "view"];

export interface ListingDef {
  id: string;
  address: string;
  suburb: string;
  type: ListingType;
  beds: number;
  baths: number;
  cars: number;
  land: number;
  area: number;
  price: number;
  method: SaleMethod;
  status: ListingStatus;
  featured: boolean;
  agentId: string;
  daysAgo: number;
  /** Days until auction, when the method is auction. */
  auctionIn?: number;
  headline: string;
  description: string;
  features: string[];
  highlights: string[];
  art: Omit<ArtParams, "shots">;
  views: number;
}

const common = ["Ducted reverse-cycle air conditioning", "Integrated smart-home lighting", "Secure basement parking"];

export const LISTING_DEFS: ListingDef[] = [
  {
    id: "l-wolseley", address: "14 Wolseley Crescent", suburb: "Mosman", type: "house", beds: 5, baths: 4, cars: 3, land: 780, area: 410, price: 6_950_000, method: "guide", status: "live", featured: true, agentId: "ag-isla", daysAgo: 9,
    headline: "A glass pavilion above the harbour",
    description: "Cantilevered over a sandstone terrace, this five-bedroom residence frames the harbour from every principal room. Double-height living flows to a heated pool and a landscaped northern lawn, with a private wing for guests.",
    features: ["Heated lap pool", "Wine cellar for 600 bottles", "Home cinema", "Lift access to all levels", ...common], highlights: ["Harbour glimpses", "Heated pool", "Architect designed"],
    art: { style: "modern", sky: "dusk", hue: 38, seed: 11, outlook: "harbour" }, views: 1284,
  },
  {
    id: "l-cove", address: "3 Cove Lane", suburb: "Vaucluse", type: "waterfront", beds: 6, baths: 5, cars: 4, land: 1240, area: 620, price: 14_000_000, method: "auction", status: "live", featured: true, agentId: "ag-isla", daysAgo: 16, auctionIn: 12,
    headline: "Private jetty, north-facing, deep water",
    description: "A rare level waterfront estate with a private jetty and sunlit northern aspect. Six bedrooms are arranged around a limestone courtyard, with a boathouse and tiered gardens stepping to the water.",
    features: ["Deep-water jetty", "Boathouse with workshop", "Limestone courtyard", "Staff or guest suite", ...common], highlights: ["Deep-water jetty", "1,240 sqm", "North facing"],
    art: { style: "waterfront", sky: "dawn", hue: 200, seed: 23, outlook: "harbour" }, views: 2310,
  },
  {
    id: "l-cross", address: "Penthouse 1201, 8 Cross Street", suburb: "Double Bay", type: "penthouse", beds: 4, baths: 3, cars: 2, land: 0, area: 340, price: 9_800_000, method: "guide", status: "live", featured: true, agentId: "ag-isla", daysAgo: 6,
    headline: "Sky residence with a wraparound terrace",
    description: "Occupying the entire twelfth floor, this penthouse wraps its living spaces in floor-to-ceiling glass with a continuous terrace. Walnut joinery, honed marble and a private lift lobby set a quietly confident tone.",
    features: ["Private lift lobby", "Wraparound terrace", "Marble and walnut finishes", "Concierge and residents' pool", ...common], highlights: ["Entire floor", "Harbour and city views", "Concierge"],
    art: { style: "tower", sky: "dusk", hue: 262, seed: 5, outlook: "harbour" }, views: 1768,
  },
  {
    id: "l-glenmore", address: "7 Glenmore Terrace", suburb: "Paddington", type: "terrace", beds: 3, baths: 2, cars: 1, land: 190, area: 215, price: 3_350_000, method: "guide", status: "live", featured: false, agentId: "ag-daniel", daysAgo: 21,
    headline: "Victorian lace with a contemporary spine",
    description: "A restored Victorian terrace with original iron lacework, cedar joinery and a rear extension that opens to a sunlit courtyard. Moments from Oxford Street and the Paddington Reservoir Gardens.",
    features: ["Original cedar joinery", "Sunlit courtyard", "Wood fireplaces", "Off-street parking"], highlights: ["Period details", "Courtyard", "Walk to cafés"],
    art: { style: "terrace", sky: "day", hue: 12, seed: 31, outlook: "garden" }, views: 842,
  },
  {
    id: "l-beattie", address: "41 Beattie Street", suburb: "Balmain", type: "house", beds: 4, baths: 3, cars: 1, land: 340, area: 260, price: 4_200_000, method: "offers", status: "live", featured: false, agentId: "ag-marcus", daysAgo: 13,
    headline: "Sandstone cottage, reimagined",
    description: "A heritage sandstone cottage extended with a calm timber-lined pavilion. Four bedrooms, a plunge pool and sweeping views to the Anzac Bridge make this a refined family retreat in the heart of Balmain.",
    features: ["Plunge pool", "Timber-lined pavilion", "Heritage sandstone", "Studio above garage"], highlights: ["Bridge views", "Plunge pool", "Heritage listed"],
    art: { style: "heritage", sky: "dawn", hue: 28, seed: 7, outlook: "city" }, views: 976,
  },
  {
    id: "l-campbell", address: "9/26 Campbell Parade", suburb: "Bondi", type: "apartment", beds: 2, baths: 2, cars: 1, land: 0, area: 112, price: 2_150_000, method: "guide", status: "live", featured: false, agentId: "ag-priya", daysAgo: 4,
    headline: "Beachfront living above the promenade",
    description: "Wake to the Pacific from this light-filled beachfront apartment. Oak floors, a stone kitchen and a sheltered balcony make the most of the sea breeze, a short step from the sand.",
    features: ["Ocean-facing balcony", "Stone kitchen", "Oak floors", "Boutique building of twelve"], highlights: ["Beachfront", "Ocean views", "Boutique block"],
    art: { style: "tower", sky: "day", hue: 190, seed: 19, outlook: "ocean" }, views: 1450,
  },
  {
    id: "l-headland", address: "2 Headland Walk", suburb: "Manly", type: "house", beds: 4, baths: 3, cars: 2, land: 560, area: 330, price: 5_400_000, method: "auction", status: "live", featured: true, agentId: "ag-priya", daysAgo: 11, auctionIn: 8,
    headline: "Headland home with the ocean on two sides",
    description: "Set on a quiet headland, this four-bedroom home pairs raw concrete with warm timber and sea-facing glazing. A north-facing lawn, outdoor shower and a short stroll to the Manly shoreline complete the picture.",
    features: ["Ocean views on two sides", "Outdoor shower and fire pit", "Raw concrete and oak", "Solar and battery"], highlights: ["Headland position", "Ocean views", "Solar and battery"],
    art: { style: "modern", sky: "dawn", hue: 168, seed: 41, outlook: "ocean" }, views: 1190,
  },
  {
    id: "l-foveaux", address: "305/12 Foveaux Street", suburb: "Surry Hills", type: "apartment", beds: 2, baths: 1, cars: 1, land: 0, area: 88, price: 1_280_000, method: "guide", status: "live", featured: false, agentId: "ag-daniel", daysAgo: 3,
    headline: "Warehouse character, city convenience",
    description: "A converted warehouse apartment with exposed brick, five-metre ceilings and a mezzanine bedroom. The best of Surry Hills is on the doorstep.",
    features: ["Exposed brick and timber beams", "Mezzanine bedroom", "Secure parking", "Rooftop terrace access"], highlights: ["Warehouse conversion", "5 m ceilings", "Walk to everything"],
    art: { style: "heritage", sky: "night", hue: 18, seed: 3, outlook: "city" }, views: 612,
  },
  {
    id: "l-kenilworth", address: "18 Kenilworth Avenue", suburb: "Lane Cove", type: "house", beds: 5, baths: 3, cars: 2, land: 910, area: 360, price: 3_850_000, method: "guide", status: "live", featured: false, agentId: "ag-marcus", daysAgo: 18,
    headline: "Family living beside the river reserve",
    description: "A generous five-bedroom family home backing onto bushland reserve. A north-facing pool terrace, a library and flexible guest quarters give each member of the family a place of their own.",
    features: ["Pool and entertaining terrace", "Library and study", "Guest quarters", "Bush reserve outlook"], highlights: ["Backs onto reserve", "910 sqm", "Pool"],
    art: { style: "modern", sky: "day", hue: 112, seed: 27, outlook: "garden" }, views: 734,
  },
  {
    id: "l-enmore", address: "56 Enmore Lane", suburb: "Newtown", type: "terrace", beds: 3, baths: 2, cars: 0, land: 150, area: 190, price: 2_450_000, method: "offers", status: "live", featured: false, agentId: "ag-daniel", daysAgo: 8,
    headline: "A colourful terrace with a hidden garden",
    description: "A painted Newtown terrace with a surprising rear garden, a skylit kitchen and three generous bedrooms. Steps from King Street dining and the station.",
    features: ["Skylit kitchen", "Private rear garden", "Original fireplaces", "Walk to station"], highlights: ["Rear garden", "Walk to King Street", "Skylit kitchen"],
    art: { style: "terrace", sky: "dusk", hue: 330, seed: 15, outlook: "garden" }, views: 521,
  },
  {
    id: "l-gladswood", address: "1 Gladswood Point", suburb: "Double Bay", type: "waterfront", beds: 5, baths: 4, cars: 3, land: 980, area: 540, price: 11_500_000, method: "guide", status: "under-offer", featured: false, agentId: "ag-isla", daysAgo: 34,
    headline: "Point position with 270-degree water views",
    description: "Perched on a private point, this five-bedroom residence enjoys water views on three sides. A sandstone seawall, a deep pontoon and a glass-walled pool pavilion complete a rare offering.",
    features: ["270-degree water views", "Glass pool pavilion", "Pontoon", "Private lift"], highlights: ["Under offer", "Point position", "Pontoon"],
    art: { style: "waterfront", sky: "night", hue: 220, seed: 37, outlook: "harbour" }, views: 2054,
  },
  {
    id: "l-ramsgate", address: "14/101 Ramsgate Avenue", suburb: "Bondi", type: "apartment", beds: 2, baths: 1, cars: 1, land: 0, area: 94, price: 1_450_000, method: "guide", status: "live", featured: false, agentId: "ag-priya", daysAgo: 7,
    headline: "Bright art-deco apartment, a minute to the sand",
    description: "A restored art-deco apartment with north light, original parquetry and a glassed sunroom. Two bedrooms, a European laundry and a lock-up garage in a quiet, leafy block.",
    features: ["Original parquetry", "Glassed sunroom", "Lock-up garage", "Leafy period block"], highlights: ["Art deco", "North light", "Lock-up garage"],
    art: { style: "heritage", sky: "day", hue: 48, seed: 9, outlook: "city" }, views: 688,
  },
  {
    id: "l-parriwi", address: "33 Parriwi Road", suburb: "Mosman", type: "house", beds: 4, baths: 2, cars: 2, land: 620, area: 280, price: 4_950_000, method: "guide", status: "live", featured: false, agentId: "ag-isla", daysAgo: 24,
    headline: "Federation grace, modern calm",
    description: "A Federation home with leadlight windows and return verandahs, freshened by a pared-back kitchen and a newly landscaped garden. Four bedrooms sit well within walking distance of Balmoral Beach.",
    features: ["Return verandahs", "Leadlight windows", "Landscaped garden", "Near Balmoral Beach"], highlights: ["Federation", "Verandahs", "Walk to Balmoral"],
    art: { style: "heritage", sky: "dawn", hue: 350, seed: 29, outlook: "garden" }, views: 905,
  },
  {
    id: "l-oceanst", address: "5/72 Ocean Street", suburb: "Paddington", type: "terrace", beds: 2, baths: 2, cars: 1, land: 0, area: 128, price: 1_780_000, method: "guide", status: "live", featured: false, agentId: "ag-daniel", daysAgo: 5,
    headline: "Garden-level terrace apartment",
    description: "A calm two-bedroom garden apartment inside a grand Paddington terrace. High ceilings, original fireplaces and a private courtyard garden sit behind a discreet street frontage.",
    features: ["Private courtyard", "High ceilings", "Original fireplaces", "Garage"], highlights: ["Courtyard", "High ceilings", "Garage"],
    art: { style: "terrace", sky: "day", hue: 30, seed: 17, outlook: "garden" }, views: 447,
  },
  {
    id: "l-bourke", address: "Penthouse, 30 Bourke Street", suburb: "Surry Hills", type: "penthouse", beds: 3, baths: 2, cars: 2, land: 0, area: 210, price: 3_950_000, method: "guide", status: "live", featured: false, agentId: "ag-daniel", daysAgo: 12,
    headline: "Rooftop penthouse above the city",
    description: "A top-floor penthouse with a landscaped rooftop terrace, open fire and sweeping skyline views. Three bedrooms, a chef's kitchen and two secure car spaces in a boutique building.",
    features: ["Landscaped rooftop terrace", "Open fireplace", "Chef's kitchen", "Two car spaces"], highlights: ["Rooftop terrace", "Skyline views", "Boutique building"],
    art: { style: "tower", sky: "dusk", hue: 300, seed: 21, outlook: "city" }, views: 1021,
  },
  {
    id: "l-esplanade", address: "88 The Esplanade", suburb: "Manly", type: "apartment", beds: 3, baths: 2, cars: 2, land: 0, area: 158, price: 2_600_000, method: "guide", status: "sold", featured: false, agentId: "ag-priya", daysAgo: 52,
    headline: "Sold: oceanfront apartment on the Esplanade",
    description: "A three-bedroom oceanfront apartment on the Manly Esplanade, sold after a short campaign.",
    features: ["Oceanfront balcony", "Two car spaces", "Resort-style pool"], highlights: ["Sold"],
    art: { style: "tower", sky: "day", hue: 205, seed: 13, outlook: "ocean" }, views: 1630,
  },
  {
    id: "l-longueville", address: "21 Longueville Road", suburb: "Lane Cove", type: "house", beds: 4, baths: 3, cars: 2, land: 700, area: 300, price: 3_200_000, method: "guide", status: "draft", featured: false, agentId: "ag-marcus", daysAgo: 1,
    headline: "Draft: contemporary family home, photography pending",
    description: "A four-bedroom contemporary home in Lane Cove awaiting photography and copy before it goes live.",
    features: ["North-facing garden", "Pool", "Home office"], highlights: ["Coming soon"],
    art: { style: "modern", sky: "day", hue: 90, seed: 33, outlook: "garden" }, views: 0,
  },
];

export const shotsFor = (type: ListingType): ShotKind[] => (type === "apartment" || type === "penthouse" ? FLAT_SHOTS : HOUSE_SHOTS);

export const SUBURBS = ["Mosman", "Vaucluse", "Double Bay", "Paddington", "Balmain", "Bondi", "Manly", "Surry Hills", "Lane Cove", "Newtown"];

export const TYPE_LABEL: Record<ListingType, string> = { house: "House", apartment: "Apartment", penthouse: "Penthouse", terrace: "Terrace", waterfront: "Waterfront" };
