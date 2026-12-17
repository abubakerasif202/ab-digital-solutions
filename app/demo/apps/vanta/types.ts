/** Plain-JSON state for the VANTA Objects demo. Money is in AUD dollars, GST-inclusive. */

export type Category = "audio" | "wearables" | "desk" | "travel" | "home" | "lighting";
export type ArtForm =
  | "headphones" | "speaker" | "earbuds" | "watch" | "band" | "keyboard" | "lamp"
  | "charger" | "tower" | "bag" | "carafe" | "orb" | "wallet";

export interface Colourway { id: string; name: string; hex: string; hex2: string }
export interface VariationOption { id: string; label: string; delta: number }

export interface Product {
  id: string;
  name: string;
  tagline: string;
  blurb: string;
  category: Category;
  form: ArtForm;
  basePrice: number;
  /** Struck-through "was" price. Present and above basePrice means the product is on sale. */
  compareAt: number | null;
  sku: string;
  colourways: Colourway[];
  variationLabel: string;
  options: VariationOption[];
  specs: [string, string][];
  status: "active" | "draft";
  featured: boolean;
  createdAt: number;
  reorderPoint: number;
  /** Units on hand per variant, keyed `colourId|optionId`. */
  stock: Record<string, number>;
}

export type ShippingMethod = "standard" | "express";
export type OrderStatus = "placed" | "packed" | "shipped" | "delivered" | "cancelled";

export interface CartLine { productId: string; colourId: string; optionId: string; qty: number }

export interface OrderLine {
  productId: string;
  name: string;
  colourId: string;
  optionId: string;
  variantLabel: string;
  sku: string;
  unitPrice: number;
  qty: number;
  refundedQty: number;
}

export interface TrackEvent { at: number; stage: OrderStatus | "transit"; text: string; place?: string }

export interface Refund {
  id: string;
  at: number;
  amount: number;
  reason: string;
  restock: boolean;
  kind: "full" | "partial";
  lines: { index: number; qty: number }[];
}

export interface Address { line1?: string; suburb: string; state: string; postcode: string }

export interface Order {
  id: string;
  number: number;
  placedAt: number;
  email: string;
  name: string;
  phone?: string;
  address: Address;
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  promoCode: string | null;
  method: ShippingMethod;
  status: OrderStatus;
  refunds: Refund[];
  refundedTotal: number;
  tracking: { carrier: string; number: string } | null;
  events: TrackEvent[];
  notes: string[];
  cardLast4: string;
}

export type PromoType = "percent" | "fixed" | "freeship";
export interface Promo {
  code: string;
  type: PromoType;
  value: number;
  minSpend: number;
  expiresAt: number | null;
  usageLimit: number | null;
  active: boolean;
  description: string;
}

export interface Notice {
  id: string;
  at: number;
  kind: "low-stock" | "out-of-stock" | "order" | "refund";
  text: string;
  productId?: string;
  read: boolean;
}

export interface StockLog {
  id: string;
  at: number;
  productId: string;
  variantKey: string;
  delta: number;
  reason: string;
  after: number;
}

export interface DaySessions { ts: number; sessions: number }

export interface VantaState {
  products: Product[];
  orders: Order[];
  promos: Promo[];
  traffic: DaySessions[];
  notices: Notice[];
  stockLog: StockLog[];
  cart: CartLine[];
  wishlist: string[];
  promoCode: string | null;
  sessionOrderIds: string[];
  highlightOrderId: string | null;
  nextOrderNo: number;
  seq: number;
}

export interface PricedLine {
  index: number;
  key: string;
  productId: string;
  colourId: string;
  optionId: string;
  name: string;
  colourName: string;
  optionLabel: string;
  sku: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
  stock: number;
  product: Product | null;
  issue: string | null;
}

export interface CartPricing {
  lines: PricedLine[];
  itemCount: number;
  subtotal: number;
  discount: number;
  promo: Promo | null;
  promoError: string | null;
  shipping: number;
  total: number;
  gst: number;
  issues: string[];
  freeShipGap: number;
}

export interface CheckoutDetails {
  email: string; name: string; phone: string;
  line1: string; suburb: string; state: string; postcode: string;
  cardNumber: string; expiry: string; cvc: string;
}

export interface DayPoint { ts: number; revenue: number; orders: number; aov: number; sessions: number }
export interface Kpi { value: number; previous: number; delta: number | null }
export interface Analytics {
  days: DayPoint[];
  previous: DayPoint[];
  kpis: { revenue: Kpi; orders: Kpi; aov: Kpi; conversion: Kpi; units: Kpi; refundRate: Kpi };
  byCategory: { label: string; value: number }[];
  topProducts: { id: string; label: string; value: number; units: number }[];
  byState: { label: string; value: number; orders: number }[];
}

export interface Insight { id: string; tone: "warn" | "good" | "info"; headline: string; detail: string; rank: number }
export interface CustomerRow {
  email: string; name: string; suburb: string; state: string;
  orders: number; ltv: number; lastAt: number; segment: "New" | "Returning" | "VIP";
}
