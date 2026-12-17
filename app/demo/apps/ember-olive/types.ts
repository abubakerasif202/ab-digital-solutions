/** Shared data shapes for Ember & Olive. Plain JSON only: the whole state is saved to localStorage. */

export type Category = "share" | "fire" | "pasta" | "sides" | "dessert" | "drinks";
export type Tag = "V" | "VG" | "GF" | "DF" | "N";
export type ArtKind = "bread" | "soft" | "prawns" | "meat" | "fish" | "chicken" | "pasta" | "risotto" | "greens" | "cake" | "pot" | "fruit" | "wine" | "can" | "soda" | "cocktail";

export interface Option {
  id: string;
  label: string;
  price: number;
}

export interface Dish {
  id: string;
  name: string;
  cat: Category;
  price: number;
  desc: string;
  tags: Tag[];
  art: ArtKind;
  /** false = the kitchen has 86'd it by hand. Stock can also sell it out (see isSoldOut). */
  available: boolean;
  /** A required choice (size, doneness, protein). */
  choiceLabel?: string;
  choices?: Option[];
  extras?: Option[];
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  stock: number;
  par: number;
}

export type Channel = "dine-in" | "pickup" | "delivery";
export type OrderStatus = "received" | "preparing" | "ready" | "completed" | "cancelled" | "rejected";
export type Payment = "paid" | "unpaid" | "refunded";

export interface CartLine {
  id: string;
  dishId: string;
  name: string;
  /** Unit price including the chosen option and extras. */
  unit: number;
  qty: number;
  choice?: string;
  extras: string[];
  /** Dietary requests such as "Gluten free" or "Nut allergy". */
  diet: string[];
  note: string;
}

export interface Order {
  id: string;
  number: string;
  channel: Channel;
  status: OrderStatus;
  payment: Payment;
  items: CartLine[];
  ticks: Record<string, boolean>;
  customer: { name: string; phone: string; email: string };
  address?: { street: string; suburb: string; postcode: string; notes: string };
  /** Scheduled pickup or delivery time; null means as soon as possible. */
  slot: number | null;
  placedAt: number;
  updatedAt: number;
  etaAt: number;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  promo?: string;
  notes: string;
  covers?: number;
  /** Placed through the website this session and not yet acknowledged by an admin. */
  fresh: boolean;
  timeline: { status: OrderStatus; at: number }[];
  cancelReason?: string;
}

export type TableState = "free" | "seated" | "bill";

export interface Table {
  id: string;
  name: string;
  seats: number;
  x: number;
  y: number;
  shape: "round" | "square" | "long";
  state: TableState;
  party: number;
  seatedAt: number | null;
  resId: string | null;
}

export type ReservationStatus = "booked" | "seated" | "completed" | "no-show" | "cancelled";

export interface Reservation {
  id: string;
  ref: string;
  name: string;
  phone: string;
  email: string;
  party: number;
  start: number;
  durationMin: number;
  tableId: string | null;
  status: ReservationStatus;
  notes: string;
  createdAt: number;
}

export type Role = "kitchen" | "floor" | "bar";

export interface Staff {
  id: string;
  name: string;
  role: Role;
  rate: number;
}

export interface Shift {
  id: string;
  staffId: string;
  /** 0 = Monday ... 6 = Sunday */
  day: number;
  start: number;
  end: number;
}

export interface HistoryDay {
  day: number;
  revenue: number;
  orders: number;
  dineIn: number;
  pickup: number;
  delivery: number;
}

export interface State {
  menu: Dish[];
  ingredients: Ingredient[];
  recipes: Record<string, Record<string, number>>;
  orders: Order[];
  nextOrderNo: number;
  tables: Table[];
  reservations: Reservation[];
  nextResNo: number;
  staff: Staff[];
  rosters: Record<string, Shift[]>;
  history: HistoryDay[];
  hourlyBase: number[];
  dishBase: Record<string, number>;
  target: number;
  mine: string[];
  cart: CartLine[];
  idCounter: number;
}
