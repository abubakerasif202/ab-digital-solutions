import type { Category, Dish, Ingredient, Staff, Table, Option } from "./types";

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "share", label: "Share plates" },
  { id: "fire", label: "From the fire" },
  { id: "pasta", label: "Pasta & grains" },
  { id: "sides", label: "Sides" },
  { id: "dessert", label: "Desserts" },
  { id: "drinks", label: "Drinks" },
];

export const TAG_LABEL: Record<string, string> = {
  V: "Vegetarian",
  VG: "Vegan",
  GF: "Gluten free",
  DF: "Dairy free",
  N: "Contains nuts",
};

export const DIET_REQUESTS = ["Gluten free", "Dairy free", "Vegetarian", "Nut allergy (severe)", "Shellfish allergy"];

/** Suburbs we deliver to, with their postcodes. */
export const COVERAGE: Record<string, string> = {
  Newtown: "2042",
  Enmore: "2042",
  Marrickville: "2204",
  "Dulwich Hill": "2203",
  Petersham: "2049",
  Stanmore: "2048",
  Camperdown: "2050",
  Erskineville: "2043",
  "St Peters": "2044",
  Sydenham: "2044",
  Tempe: "2044",
  Leichhardt: "2040",
  Lilyfield: "2040",
  Annandale: "2038",
  Haberfield: "2045",
  "Summer Hill": "2130",
  Ashfield: "2131",
};

export const PROMOS: Record<string, { label: string; percent?: number; flat?: number; minSpend: number }> = {
  EMBER10: { label: "10% off your food", percent: 10, minSpend: 0 },
  SHARE5: { label: "$5 off orders over $40", flat: 5, minSpend: 40 },
};

export const DELIVERY_FEE = 8.5;
export const FREE_DELIVERY_OVER = 90;
export const MIN_DELIVERY = 35;
export const PICKUP_LEAD_MIN = 25;

const o = (id: string, label: string, price = 0): Option => ({ id, label, price });

const doneness = [o("rare", "Rare"), o("mr", "Medium rare"), o("med", "Medium"), o("mw", "Medium well")];
const sauces = [o("pep", "Green peppercorn sauce", 3), o("bear", "Bearnaise", 3), o("marrow", "Extra bone marrow butter", 6)];

type Seed = Omit<Dish, "available">;

const MENU: Seed[] = [
  { id: "d-sourdough", name: "Wood-fired sourdough", cat: "share", price: 14, art: "bread", tags: ["V"], desc: "Warm from the oven with whipped ricotta, native thyme and Hawkesbury honey.", extras: [o("oil", "Extra virgin olive oil dip", 3)] },
  { id: "d-burrata", name: "Burrata & charred stone fruit", cat: "share", price: 22, art: "soft", tags: ["V", "GF", "N"], desc: "Creamy burrata, grilled nectarines, pistachio and aged balsamic." },
  { id: "d-prawns", name: "King prawns, chilli oil", cat: "share", price: 26, art: "prawns", tags: ["GF", "DF"], desc: "Ember-grilled prawns, lemon myrtle and slow-cooked chilli oil.", choiceLabel: "Serve", choices: [o("six", "Six prawns"), o("twelve", "Twelve prawns", 22)] },
  { id: "d-beet", name: "Ember-roasted beetroot", cat: "share", price: 18, art: "greens", tags: ["V", "GF", "N"], desc: "Labne, hazelnut dukkah, saltbush and pickled red onion." },
  { id: "d-roo", name: "Kangaroo carpaccio", cat: "share", price: 24, art: "meat", tags: ["GF", "DF"], desc: "Shaved kangaroo loin, mountain pepper, finger lime and macadamia oil." },
  { id: "d-eggplant", name: "Smoked eggplant, pomegranate", cat: "share", price: 16, art: "soft", tags: ["VG", "GF", "DF"], desc: "Silky smoked eggplant, tahini, pomegranate and warm flatbread." },
  { id: "d-ribeye", name: "Rib-eye, bone marrow butter", cat: "fire", price: 52, art: "meat", tags: ["GF"], desc: "300g grass-fed rib-eye from the Southern Highlands, finished over ironbark coals.", choiceLabel: "Doneness", choices: doneness, extras: sauces },
  { id: "d-lamb", name: "Eight-hour lamb shoulder", cat: "fire", price: 44, art: "meat", tags: ["GF", "DF"], desc: "Pulled from the bone, salsa verde, charred lemon and crisp rosemary potatoes.", choiceLabel: "Size", choices: [o("one", "Single"), o("two", "To share, for two", 38)] },
  { id: "d-barra", name: "Barramundi, fennel & lemon", cat: "fire", price: 34, art: "fish", tags: ["GF", "DF"], desc: "Line-caught barramundi roasted whole on the bone with fennel and preserved lemon.", choiceLabel: "Size", choices: [o("half", "Half fish"), o("whole", "Whole fish", 32)] },
  { id: "d-chicken", name: "Spatchcock, harissa yoghurt", cat: "fire", price: 38, art: "chicken", tags: ["GF"], desc: "Free-range spatchcock chicken, harissa, cool yoghurt and burnt lemon." },
  { id: "d-pork", name: "Pork belly, apple & crackling", cat: "fire", price: 36, art: "meat", tags: ["GF", "DF"], desc: "Slow-braised belly, roasted apple, fennel pollen and glassy crackling." },
  { id: "d-cauli", name: "Cauliflower steak, tahini", cat: "fire", price: 32, art: "greens", tags: ["VG", "GF", "DF"], desc: "Whole-roasted cauliflower, tahini, golden raisins and toasted seeds." },
  { id: "d-ragu", name: "Pappardelle, slow beef ragu", cat: "pasta", price: 32, art: "pasta", tags: ["DF"], desc: "Hand-cut pappardelle, ten-hour beef ragu and shaved pecorino.", choiceLabel: "Size", choices: [o("ent", "Entree", 0), o("main", "Main", 8)] },
  { id: "d-risotto", name: "Wild mushroom risotto", cat: "pasta", price: 34, art: "risotto", tags: ["V", "GF"], desc: "Carnaroli rice, foraged mushrooms, thyme butter and aged parmesan." },
  { id: "d-linguine", name: "Spanner crab linguine", cat: "pasta", price: 38, art: "pasta", tags: ["DF"], desc: "Queensland spanner crab, chilli, lemon and parsley in a light bisque." },
  { id: "d-gnocchi", name: "Ricotta gnocchi, burnt butter", cat: "pasta", price: 30, art: "pasta", tags: ["V"], desc: "Pillowy ricotta gnocchi, sage, brown butter and toasted breadcrumbs." },
  { id: "d-potato", name: "Wood-fired potatoes", cat: "sides", price: 12, art: "bread", tags: ["VG", "GF", "DF"], desc: "Crisp-edged potatoes, rosemary salt and garlic confit." },
  { id: "d-broccolini", name: "Charred broccolini", cat: "sides", price: 14, art: "greens", tags: ["VG", "GF", "DF", "N"], desc: "Chilli, lemon, roasted almonds and olive oil." },
  { id: "d-salad", name: "Garden salad", cat: "sides", price: 11, art: "greens", tags: ["VG", "GF", "DF"], desc: "Little gem, shaved fennel, herbs and lemon vinaigrette." },
  { id: "d-corn", name: "Grilled corn, chipotle butter", cat: "sides", price: 13, art: "greens", tags: ["V", "GF"], desc: "Charred sweetcorn, chipotle butter, parmesan and lime." },
  { id: "d-cake", name: "Olive oil & honey cake", cat: "dessert", price: 16, art: "cake", tags: ["V"], desc: "Burnt honey syrup, crème fraîche and candied orange." },
  { id: "d-pot", name: "Dark chocolate pot", cat: "dessert", price: 16, art: "pot", tags: ["V", "GF"], desc: "70% Tasmanian chocolate, sea salt, olive oil and a shard of wafer." },
  { id: "d-peach", name: "Roasted peaches, gelato", cat: "dessert", price: 15, art: "fruit", tags: ["V", "GF"], desc: "Wood-roasted peaches, vanilla bean gelato and toasted almond." },
  { id: "d-pav", name: "Pavlova, passionfruit", cat: "dessert", price: 16, art: "fruit", tags: ["V", "GF"], desc: "Crisp meringue, whipped cream, passionfruit and strawberries." },
  { id: "d-pinot", name: "Pinot noir, Orange NSW", cat: "drinks", price: 15, art: "wine", tags: ["V", "GF", "DF"], desc: "Silky, cherry-bright red from the Orange region.", choiceLabel: "Pour", choices: [o("150", "150 ml"), o("250", "250 ml", 7)] },
  { id: "d-semillon", name: "Hunter Valley semillon", cat: "drinks", price: 14, art: "wine", tags: ["V", "GF", "DF"], desc: "Citrus, crisp and long. A classic with the prawns.", choiceLabel: "Pour", choices: [o("150", "150 ml"), o("250", "250 ml", 7)] },
  { id: "d-ale", name: "Inner West pale ale", cat: "drinks", price: 9, art: "can", tags: ["V", "DF"], desc: "Local pale ale, tropical and dry. 375 ml can." },
  { id: "d-soda", name: "Lemon, mint & olive-leaf soda", cat: "drinks", price: 8, art: "soda", tags: ["VG", "GF", "DF"], desc: "House-made and not too sweet." },
  { id: "d-martini", name: "Espresso martini", cat: "drinks", price: 19, art: "cocktail", tags: ["V", "GF", "DF"], desc: "Cold-drip coffee, vodka and a touch of wattleseed." },
  { id: "d-water", name: "Sparkling mineral water", cat: "drinks", price: 7, art: "can", tags: ["VG", "GF", "DF"], desc: "750 ml bottle for the table." },
];

export const DISHES: Dish[] = MENU.map((d) => ({ ...d, available: true }));

export const INGREDIENTS: Ingredient[] = [
  { id: "lamb", name: "Lamb shoulder", unit: "kg", stock: 12, par: 15 },
  { id: "ribeye", name: "Rib-eye and beef", unit: "kg", stock: 9, par: 12 },
  { id: "barra", name: "Barramundi", unit: "kg", stock: 2.4, par: 8 },
  { id: "prawn", name: "King prawns", unit: "kg", stock: 4.2, par: 6 },
  { id: "chicken", name: "Spatchcock chicken", unit: "each", stock: 14, par: 16 },
  { id: "pork", name: "Pork belly", unit: "kg", stock: 7, par: 8 },
  { id: "burrata", name: "Burrata", unit: "each", stock: 16, par: 18 },
  { id: "sourdough", name: "Sourdough loaves", unit: "each", stock: 10, par: 12 },
  { id: "pasta", name: "Fresh pasta", unit: "kg", stock: 8, par: 10 },
  { id: "rice", name: "Carnaroli rice", unit: "kg", stock: 6, par: 6 },
  { id: "mushroom", name: "Wild mushrooms", unit: "kg", stock: 0.7, par: 4 },
  { id: "crab", name: "Spanner crab meat", unit: "kg", stock: 3, par: 4 },
  { id: "potato", name: "Potatoes", unit: "kg", stock: 20, par: 20 },
  { id: "greens", name: "Seasonal greens", unit: "kg", stock: 6, par: 8 },
  { id: "cream", name: "Cream and dairy", unit: "L", stock: 9, par: 10 },
  { id: "choc", name: "Dark chocolate", unit: "kg", stock: 3, par: 3 },
  { id: "fruit", name: "Stone fruit", unit: "kg", stock: 5, par: 6 },
  { id: "wine", name: "House wine", unit: "bottles", stock: 20, par: 24 },
];

/** Ingredient used per portion, by dish. */
export const RECIPES: Record<string, Record<string, number>> = {
  "d-sourdough": { sourdough: 0.25, cream: 0.03 },
  "d-burrata": { burrata: 1, fruit: 0.1 },
  "d-prawns": { prawn: 0.18 },
  "d-beet": { greens: 0.2 },
  "d-eggplant": { greens: 0.15 },
  "d-ribeye": { ribeye: 0.35 },
  "d-lamb": { lamb: 0.4 },
  "d-barra": { barra: 0.6 },
  "d-chicken": { chicken: 1 },
  "d-pork": { pork: 0.3 },
  "d-cauli": { greens: 0.3 },
  "d-ragu": { pasta: 0.15, ribeye: 0.1 },
  "d-risotto": { rice: 0.1, mushroom: 0.2, cream: 0.05 },
  "d-linguine": { pasta: 0.15, crab: 0.12 },
  "d-gnocchi": { pasta: 0.15, cream: 0.05 },
  "d-potato": { potato: 0.3 },
  "d-broccolini": { greens: 0.2 },
  "d-salad": { greens: 0.15 },
  "d-corn": { greens: 0.2, cream: 0.03 },
  "d-cake": { cream: 0.05 },
  "d-pot": { choc: 0.1, cream: 0.05 },
  "d-peach": { fruit: 0.2, cream: 0.05 },
  "d-pav": { cream: 0.08, fruit: 0.1 },
  "d-pinot": { wine: 0.2 },
  "d-semillon": { wine: 0.2 },
};

const t = (id: string, seats: number, x: number, y: number, shape: Table["shape"]): Table => ({
  id,
  name: id.toUpperCase(),
  seats,
  x,
  y,
  shape,
  state: "free",
  party: 0,
  seatedAt: null,
  resId: null,
});

export const TABLES: Table[] = [
  t("t1", 2, 70, 70, "round"),
  t("t2", 2, 170, 70, "round"),
  t("t3", 2, 270, 70, "round"),
  t("t4", 2, 370, 70, "round"),
  t("t5", 4, 70, 190, "square"),
  t("t6", 4, 190, 190, "square"),
  t("t7", 4, 310, 190, "square"),
  t("t8", 4, 430, 190, "square"),
  t("t9", 6, 90, 320, "long"),
  t("t10", 6, 250, 320, "long"),
  t("t11", 8, 430, 320, "long"),
  t("t12", 10, 560, 130, "long"),
];

export const STAFF: Staff[] = [
  { id: "s1", name: "Marco Bellini", role: "kitchen", rate: 42 },
  { id: "s2", name: "Priya Nair", role: "kitchen", rate: 34 },
  { id: "s3", name: "Tom Hargreaves", role: "kitchen", rate: 29 },
  { id: "s4", name: "Jess Kowalski", role: "floor", rate: 33 },
  { id: "s5", name: "Aiden Walsh", role: "floor", rate: 29 },
  { id: "s6", name: "Mei Tanaka", role: "floor", rate: 29 },
  { id: "s7", name: "Lucia Romano", role: "bar", rate: 34 },
  { id: "s8", name: "Sam Okafor", role: "bar", rate: 30 },
];

export const ROLE_LABEL = { kitchen: "Kitchen", floor: "Floor", bar: "Bar" } as const;
