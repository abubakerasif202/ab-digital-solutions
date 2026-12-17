import type { ArtForm, Category, Colourway, Product, VariationOption } from "./types";

/** The colourways the studio can offer. Admin can switch these on and off per product. */
export const PALETTE: Colourway[] = [
  { id: "graphite", name: "Graphite", hex: "#2D2E32", hex2: "#6B6F78" },
  { id: "silver", name: "Silver", hex: "#C6C9CF", hex2: "#8A8E96" },
  { id: "bone", name: "Bone", hex: "#E6E1D4", hex2: "#B7AD97" },
  { id: "ink", name: "Ink", hex: "#121214", hex2: "#3E3F45" },
  { id: "ember", name: "Ember", hex: "#C4533A", hex2: "#7C2F20" },
  { id: "sage", name: "Sage", hex: "#8C9886", hex2: "#586454" },
  { id: "oat", name: "Oat", hex: "#CBBDA3", hex2: "#8E7F66" },
  { id: "slate", name: "Slate", hex: "#4A5869", hex2: "#2A3441" },
];

export const colour = (id: string): Colourway => PALETTE.find((c) => c.id === id) ?? PALETTE[0];
export const pick = (...ids: string[]) => ids.map(colour);

export const CATEGORY_LABEL: Record<Category, string> = {
  audio: "Audio", wearables: "Wearables", desk: "Desk", travel: "Travel", home: "Home", lighting: "Lighting",
};
export const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[];

export const FORM_LABEL: Record<ArtForm, string> = {
  headphones: "Headphones", speaker: "Speaker", earbuds: "Earbuds", watch: "Watch", band: "Band", keyboard: "Keyboard",
  lamp: "Desk lamp", charger: "Charger", tower: "Tower", bag: "Bag", carafe: "Carafe", orb: "Glass orb", wallet: "Wallet",
};

const opt = (id: string, label: string, delta = 0): VariationOption => ({ id, label, delta });
export const STD: VariationOption[] = [opt("std", "Standard")];

interface Seed {
  id: string; name: string; tagline: string; blurb: string; category: Category; form: ArtForm;
  price: number; was?: number; sku: string; colours: string[]; vLabel: string; options: VariationOption[];
  specs: [string, string][]; featured?: boolean; daysOld: number; reorder: number; units: number;
}

const SEEDS: Seed[] = [
  { id: "meridian", name: "Meridian Over-ear", tagline: "Reference-grade wireless headphones", category: "audio", form: "headphones",
    blurb: "Machined aluminium cups, a memory-foam band and 40 mm beryllium-coated drivers tuned in a Sydney studio. Forty hours of battery, and a wired mode for when you need none.",
    price: 449, sku: "MER", colours: ["graphite", "silver", "bone"], vLabel: "Edition", options: [opt("std", "Standard"), opt("case", "With travel case", 40)],
    specs: [["Drivers", "40 mm beryllium-coated"], ["Battery", "40 hours"], ["Connection", "Bluetooth 5.3, USB-C, 3.5 mm"], ["Weight", "262 g"]], featured: true, daysOld: 400, reorder: 12, units: 38 },
  { id: "orbit", name: "Orbit Speaker", tagline: "Room-filling sound in a spun-metal sphere", category: "audio", form: "speaker",
    blurb: "A 360 degree speaker cast from a single block of spun aluminium. Two passive radiators give it the low end of something three times its size.",
    price: 329, was: 379, sku: "ORB", colours: ["ink", "silver", "ember"], vLabel: "Size", options: [opt("mini", "Mini", -90), opt("std", "Standard")],
    specs: [["Output", "60 W, 360 degree"], ["Battery", "24 hours"], ["Rating", "IP67 sealed"], ["Weight", "1.4 kg"]], daysOld: 300, reorder: 10, units: 44 },
  { id: "halo", name: "Halo Earbuds", tagline: "Active noise cancelling that disappears", category: "audio", form: "earbuds",
    blurb: "Six microphones, an adaptive transparency mode and a charging case milled from the same stock as the buds. Eight hours a charge, thirty with the case.",
    price: 249, sku: "HAL", colours: ["bone", "graphite", "sage"], vLabel: "Case", options: [opt("std", "USB-C case"), opt("wl", "Wireless-charging case", 30)],
    specs: [["Noise cancelling", "Adaptive, 6 microphones"], ["Battery", "8 h + 22 h in case"], ["Rating", "IPX4"], ["Weight", "5.4 g per bud"]], daysOld: 200, reorder: 14, units: 52 },
  { id: "chronos", name: "Chronos Watch", tagline: "A watch that keeps the day, not the noise", category: "wearables", form: "watch",
    blurb: "A sapphire crystal over a matte dial, with a week of battery and a quiet haptic for notifications that actually matter.",
    price: 599, sku: "CHR", colours: ["graphite", "silver", "ember"], vLabel: "Case size", options: [opt("40", "40 mm"), opt("44", "44 mm", 40)],
    specs: [["Crystal", "Sapphire"], ["Battery", "7 days"], ["Water resistance", "100 m"], ["Case", "Titanium"]], featured: true, daysOld: 120, reorder: 8, units: 20 },
  { id: "pulse", name: "Pulse Band", tagline: "Recovery tracking without a screen", category: "wearables", form: "band",
    blurb: "A screenless band that tracks sleep, strain and recovery, and wakes you with a gentle pulse on the wrist. Nothing to charge more than once a fortnight.",
    price: 199, was: 249, sku: "PUL", colours: ["ink", "oat", "sage"], vLabel: "Strap", options: [opt("s", "Small"), opt("m", "Medium"), opt("l", "Large")],
    specs: [["Sensors", "Optical HR, SpO2, skin temperature"], ["Battery", "14 days"], ["Rating", "50 m water resistant"], ["Weight", "22 g"]], daysOld: 90, reorder: 10, units: 33 },
  { id: "slate-kb", name: "Slate Keyboard", tagline: "A mechanical keyboard cut from one slab", category: "desk", form: "keyboard",
    blurb: "A CNC aluminium chassis, gasket-mounted plate and low-profile linear switches. It sounds like rain on a tin roof, only quieter.",
    price: 279, sku: "SLK", colours: ["graphite", "silver", "bone"], vLabel: "Layout", options: [opt("compact", "75 per cent"), opt("full", "Full size", 40)],
    specs: [["Switches", "Low-profile linear, hot-swap"], ["Connection", "Bluetooth, 2.4 GHz, USB-C"], ["Battery", "4 months"], ["Chassis", "CNC aluminium"]], daysOld: 250, reorder: 10, units: 30 },
  { id: "aperture", name: "Aperture Lamp", tagline: "A task light with a considered edge", category: "lighting", form: "lamp",
    blurb: "A counterweighted arm, a glare-free diffuser and a warm-to-cool dial. It lights the page and leaves the rest of the room alone.",
    price: 219, sku: "APE", colours: ["ink", "bone", "ember"], vLabel: "Finish", options: STD,
    specs: [["Light", "2200 to 5000 K, CRI 95"], ["Output", "900 lumens"], ["Reach", "62 cm arm"], ["Power", "USB-C PD"]], daysOld: 180, reorder: 8, units: 26 },
  { id: "charger", name: "Wireless Charger Stand", tagline: "One stand for the phone, the watch and the buds", category: "desk", form: "charger",
    blurb: "A weighted stand that charges a phone upright, with a fold-out puck for earbuds. Weighted so it stays put when you lift the phone one-handed.",
    price: 129, sku: "WCS", colours: ["graphite", "silver", "bone"], vLabel: "Edition", options: STD,
    specs: [["Output", "15 W Qi2"], ["Angle", "62 degrees, landscape or portrait"], ["Cable", "1.5 m woven USB-C"], ["Base", "Zinc alloy"]], daysOld: 60, reorder: 8, units: 8 },
  { id: "tower", name: "Aer Air Purifier", tagline: "A quiet column of clean air", category: "home", form: "tower",
    blurb: "A HEPA H13 column that moves air without announcing itself. A single dial, a hidden display, and a filter you change once a year.",
    price: 499, was: 579, sku: "AER", colours: ["bone", "graphite"], vLabel: "Coverage", options: [opt("std", "Up to 40 m2"), opt("lg", "Up to 70 m2", 120)],
    specs: [["Filter", "HEPA H13 + carbon"], ["Noise", "22 dB on low"], ["Coverage", "40 m2 or 70 m2"], ["Filter life", "12 months"]], daysOld: 220, reorder: 6, units: 15 },
  { id: "voyager", name: "Voyager Weekender", tagline: "Carry-on proportions, built to be kept", category: "travel", form: "bag",
    blurb: "Waxed canvas, vegetable-tanned leather trim and a laptop sleeve that stays out of the way. Sized to meet every domestic carry-on limit.",
    price: 389, sku: "VOY", colours: ["ink", "oat", "sage"], vLabel: "Capacity", options: [opt("35", "35 litre"), opt("45", "45 litre", 60)],
    specs: [["Fabric", "Waxed cotton canvas"], ["Trim", "Vegetable-tanned leather"], ["Laptop sleeve", "Up to 16 inch"], ["Weight", "1.3 kg"]], daysOld: 270, reorder: 8, units: 24 },
  { id: "cairn", name: "Cairn Carafe", tagline: "Hand-finished ceramic for the table", category: "home", form: "carafe",
    blurb: "A glazed stoneware carafe thrown in a small Tasmanian pottery and finished with a reactive glaze, so no two come out quite alike.",
    price: 89, sku: "CAI", colours: ["bone", "sage", "slate"], vLabel: "Volume", options: [opt("750", "750 ml"), opt("1l", "1 litre", 20)],
    specs: [["Material", "Glazed stoneware"], ["Care", "Dishwasher safe"], ["Made", "Small batch, Tasmania"], ["Weight", "620 g"]], daysOld: 40, reorder: 10, units: 28 },
  { id: "eclipse", name: "Eclipse Table Light", tagline: "A glass orb that holds the evening", category: "lighting", form: "orb",
    blurb: "A hand-blown opal glass orb on a machined base, dimmed with a tap and a turn. Eighteen hours on one charge, so it travels from table to terrace.",
    price: 159, was: 189, sku: "ECL", colours: ["silver", "ember", "graphite"], vLabel: "Size", options: [opt("s", "Small"), opt("l", "Large", 50)],
    specs: [["Light", "2400 K warm, dimmable"], ["Battery", "18 hours"], ["Glass", "Hand-blown opal"], ["Charging", "USB-C"]], daysOld: 15, reorder: 10, units: 22 },
  { id: "passport", name: "Passport Wallet", tagline: "Leather that remembers where it has been", category: "travel", form: "wallet",
    blurb: "A slim travel wallet in full-grain leather with an RFID-safe lining, room for two passports, boarding passes and a pen.",
    price: 119, sku: "PAS", colours: ["ink", "oat", "ember"], vLabel: "Lining", options: STD,
    specs: [["Leather", "Full-grain, vegetable-tanned"], ["Slots", "6 cards, 2 passports"], ["Lining", "RFID-safe"], ["Size", "10 x 14 cm"]], daysOld: 25, reorder: 10, units: 35 },
];

export const vkey = (colourId: string, optionId: string) => `${colourId}|${optionId}`;

/** Spread a unit target over every variant, giving the first variants a little more. */
export function spreadStock(colours: Colourway[], options: VariationOption[], units: number): Record<string, number> {
  const keys = colours.flatMap((c) => options.map((o) => vkey(c.id, o.id)));
  const out: Record<string, number> = {};
  keys.forEach((key, i) => { out[key] = Math.max(0, Math.round(units / keys.length) + (i % 3 === 0 ? 1 : 0) - (i % 4 === 3 ? 1 : 0)); });
  return out;
}

export function seedProducts(now: number): Product[] {
  return SEEDS.map((s) => {
    const colourways = pick(...s.colours);
    return {
      id: s.id, name: s.name, tagline: s.tagline, blurb: s.blurb, category: s.category, form: s.form,
      basePrice: s.price, compareAt: s.was ?? null, sku: s.sku, colourways, variationLabel: s.vLabel, options: s.options,
      specs: s.specs, status: "active", featured: Boolean(s.featured), createdAt: now - s.daysOld * 86_400_000,
      reorderPoint: s.reorder, stock: spreadStock(colourways, s.options, s.units),
    };
  });
}

/** Relative popularity used only to shape the seeded order history. */
export const POPULARITY: Record<string, number> = {
  meridian: 7, orbit: 6, halo: 9, chronos: 4, pulse: 7, "slate-kb": 5, aperture: 4, charger: 12, tower: 2, voyager: 4, cairn: 6, eclipse: 4, passport: 6,
};
