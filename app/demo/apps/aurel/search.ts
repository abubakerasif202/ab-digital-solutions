import type { ContactErrors, ContactInput, Listing } from "./types";

export type SortKey = "newest" | "price-asc" | "price-desc";

export interface Filters {
  query: string;
  suburbs: string[];
  type: string;
  minPrice: number;
  /** 0 means no upper limit. */
  maxPrice: number;
  beds: number;
  sort: SortKey;
}

export const DEFAULT_FILTERS: Filters = { query: "", suburbs: [], type: "any", minPrice: 0, maxPrice: 0, beds: 0, sort: "newest" };

export const isPublic = (l: Listing) => l.status === "live" || l.status === "under-offer";

export function filtersActive(f: Filters): boolean {
  return f.query.trim() !== "" || f.suburbs.length > 0 || f.type !== "any" || f.minPrice > 0 || f.maxPrice > 0 || f.beds > 0;
}

/** Public listings that match the filters, in the chosen order. */
export function searchListings(listings: readonly Listing[], f: Filters): Listing[] {
  const q = f.query.trim().toLowerCase();
  const result = listings.filter((l) => {
    if (!isPublic(l)) return false;
    if (f.suburbs.length > 0 && !f.suburbs.includes(l.suburb)) return false;
    if (f.type !== "any" && l.type !== f.type) return false;
    if (f.minPrice > 0 && l.price < f.minPrice) return false;
    if (f.maxPrice > 0 && l.price > f.maxPrice) return false;
    if (f.beds > 0 && l.beds < f.beds) return false;
    if (q && !`${l.address} ${l.suburb} ${l.type} ${l.headline}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const sorted = [...result];
  if (f.sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
  else if (f.sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
  else sorted.sort((a, b) => b.listedAt - a.listedAt);
  return sorted;
}

/** Suburb and street suggestions for the hero search box. */
export function suggest(listings: readonly Listing[], query: string, limit = 6): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const out: string[] = [];
  for (const l of listings) {
    if (!isPublic(l)) continue;
    if (l.suburb.toLowerCase().startsWith(q) && !out.includes(l.suburb)) out.push(l.suburb);
  }
  for (const l of listings) {
    if (!isPublic(l)) continue;
    if (l.address.toLowerCase().includes(q) && !out.includes(l.address)) out.push(l.address);
  }
  return out.slice(0, limit);
}

export function similarListings(listings: readonly Listing[], base: Listing, limit = 3): Listing[] {
  return listings
    .filter((l) => isPublic(l) && l.id !== base.id)
    .map((l) => {
      const priceGap = Math.abs(l.price - base.price) / base.price;
      const score = (l.suburb === base.suburb ? 0 : 1) + (l.type === base.type ? 0 : 0.5) + priceGap;
      return { l, score };
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((x) => x.l);
}

export const PRICE_OPTIONS = [1_000_000, 1_500_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000, 7_500_000, 10_000_000];

export function priceText(l: Pick<Listing, "price" | "method">): string {
  const million = (n: number) => `$${Number((n / 1_000_000).toFixed(2))}M`;
  if (l.method === "auction") return `Auction, guide ${million(l.price)}`;
  if (l.method === "offers") return `Offers over ${million(l.price)}`;
  return `Price guide ${million(l.price)}`;
}

/* ---- Mortgage repayment estimate -------------------------------------------------------------- */

export type Frequency = "monthly" | "fortnightly" | "weekly";
export const PERIODS: Record<Frequency, number> = { monthly: 12, fortnightly: 26, weekly: 52 };

export interface RepaymentInput {
  price: number;
  depositPct: number;
  ratePct: number;
  years: number;
  frequency: Frequency;
}

export interface RepaymentResult {
  loan: number;
  deposit: number;
  payment: number;
  periods: number;
  totalPaid: number;
  totalInterest: number;
  /** Loan balance at the end of each year, starting with the opening balance (years + 1 points). */
  balances: number[];
  /** Cumulative interest paid at the end of each year, starting at 0. */
  interest: number[];
}

/**
 * Standard principal-and-interest amortisation: P = L * r / (1 - (1 + r)^-N), with r the periodic rate and
 * N the number of repayments. Stamp duty, fees and offset accounts are not included: it is an estimate only.
 */
export function repayment(input: RepaymentInput): RepaymentResult {
  const price = Math.max(0, input.price);
  const depositPct = Math.min(100, Math.max(0, input.depositPct));
  const years = Math.max(1, Math.round(input.years));
  const n = PERIODS[input.frequency];
  const r = Math.max(0, input.ratePct) / 100 / n;
  const periods = years * n;
  const deposit = price * (depositPct / 100);
  const loan = price - deposit;
  const payment = loan === 0 ? 0 : r === 0 ? loan / periods : (loan * r) / (1 - Math.pow(1 + r, -periods));
  const totalPaid = payment * periods;
  const balances: number[] = [loan];
  const interest: number[] = [0];
  for (let y = 1; y <= years; y += 1) {
    const k = y * n;
    const grown = Math.pow(1 + r, k);
    const balance = r === 0 ? loan - payment * k : loan * grown - (payment * (grown - 1)) / r;
    balances.push(y === years ? 0 : Math.max(0, balance));
    interest.push(payment * k - (loan - (y === years ? 0 : Math.max(0, balance))));
  }
  return { loan, deposit, payment, periods, totalPaid, totalInterest: Math.max(0, totalPaid - loan), balances, interest };
}

/* ---- Form validation -------------------------------------------------------------------------- */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContact(input: ContactInput): ContactErrors {
  const errors: ContactErrors = {};
  if (input.name.trim().length < 2) errors.name = "Please enter your full name.";
  if (!EMAIL.test(input.email.trim())) errors.email = "Enter an email address like name@example.com.au.";
  const digits = input.phone.replace(/[^\d]/g, "");
  if (digits.length < 8 || digits.length > 12) errors.phone = "Enter a phone number with 8 to 12 digits, for example 0400 555 012.";
  return errors;
}
