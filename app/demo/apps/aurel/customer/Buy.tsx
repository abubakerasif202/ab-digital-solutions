"use client";

import { useState } from "react";
import { SUBURBS } from "../data";
import { DEFAULT_FILTERS, PRICE_OPTIONS, filtersActive, searchListings, type Filters, type SortKey } from "../search";
import type { AurelState } from "../types";
import { SelectField } from "../ui/Form";
import { ListingCard } from "./ListingCard";
import css from "./customer.module.css";

interface Props {
  state: AurelState;
  filters: Filters;
  setFilters: (next: Filters) => void;
  onOpen: (id: string) => void;
  onFavourite: (id: string) => void;
  onFeature: (id: string) => void;
}

const priceOpts = (zero: string) => [{ value: "0", label: zero }, ...PRICE_OPTIONS.map((p) => ({ value: String(p), label: `$${p / 1_000_000}M` }))];

export function Buy({ state, filters, setFilters, onOpen, onFavourite, onFeature }: Props) {
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const results = searchListings(state.listings, filters);
  const patch = (p: Partial<Filters>) => {
    onFeature("search-filter");
    setFilters({ ...filters, ...p });
  };
  const toggleSuburb = (s: string) => patch({ suburbs: filters.suburbs.includes(s) ? filters.suburbs.filter((x) => x !== s) : [...filters.suburbs, s] });

  return (
    <section className={css.section} aria-labelledby="buy-title">
      <header className={css.pageHead}>
        <p className={css.eyebrowDark}>Residences for sale</p>
        <h1 id="buy-title" className={css.pageTitle}>
          Find your <em>address</em>
        </h1>
      </header>

      <div className={css.filterPanel}>
        <div className={css.chips} role="group" aria-label="Filter by suburb">
          {SUBURBS.map((s) => (
            <button key={s} type="button" className={`${css.chip} ${filters.suburbs.includes(s) ? css.chipOn : ""}`} aria-pressed={filters.suburbs.includes(s)} onClick={() => toggleSuburb(s)} data-testid={`suburb-chip-${s.toLowerCase().replace(/\s+/g, "-")}`}>
              {s}
            </button>
          ))}
        </div>
        <div className={css.filterGrid}>
          <div className={css.inlineField}>
            <label htmlFor="buy-query">Search</label>
            <input id="buy-query" type="search" value={filters.query} placeholder="Street, suburb or style" onChange={(e) => patch({ query: e.target.value })} data-testid="filter-query" />
          </div>
          <SelectField label="Property type" value={filters.type} onChange={(v) => patch({ type: v })} testId="filter-type" options={[{ value: "any", label: "Any type" }, { value: "house", label: "House" }, { value: "apartment", label: "Apartment" }, { value: "penthouse", label: "Penthouse" }, { value: "terrace", label: "Terrace" }, { value: "waterfront", label: "Waterfront" }]} />
          <SelectField label="Min price" value={String(filters.minPrice)} onChange={(v) => patch({ minPrice: Number(v) })} testId="filter-min" options={priceOpts("No minimum")} />
          <SelectField label="Max price" value={String(filters.maxPrice)} onChange={(v) => patch({ maxPrice: Number(v) })} testId="filter-max" options={priceOpts("No maximum")} />
          <SelectField label="Bedrooms" value={String(filters.beds)} onChange={(v) => patch({ beds: Number(v) })} testId="filter-beds" options={[{ value: "0", label: "Any" }, ...[2, 3, 4, 5].map((b) => ({ value: String(b), label: `${b}+` }))]} />
          <SelectField label="Sort by" value={filters.sort} onChange={(v) => patch({ sort: v as SortKey })} testId="filter-sort" options={[{ value: "newest", label: "Newest" }, { value: "price-asc", label: "Price, low to high" }, { value: "price-desc", label: "Price, high to low" }]} />
        </div>
      </div>

      <div className={css.resultsBar}>
        <p className={css.count} role="status" aria-live="polite" data-testid="result-count">
          {results.length} {results.length === 1 ? "property" : "properties"}
        </p>
        <div className={css.toggle} role="group" aria-label="Layout">
          <button type="button" aria-pressed={layout === "grid"} onClick={() => setLayout("grid")} data-testid="layout-grid">
            Grid
          </button>
          <button type="button" aria-pressed={layout === "list"} onClick={() => setLayout("list")} data-testid="layout-list">
            List
          </button>
        </div>
      </div>

      {results.length === 0 ? (
        <div className={css.empty} data-testid="empty-results">
          <h2>No residences match these filters</h2>
          <p>Widen the price range, remove a suburb or clear the search to see everything we are offering.</p>
          <button type="button" className={css.primary} onClick={() => setFilters(DEFAULT_FILTERS)} data-testid="reset-filters">
            Reset filters
          </button>
        </div>
      ) : (
        <div className={layout === "grid" ? css.grid : css.list}>
          {results.map((l) => (
            <ListingCard key={l.id} listing={l} agent={state.agents.find((a) => a.id === l.agentId)} layout={layout} favourite={state.favourites.includes(l.id)} onOpen={() => onOpen(l.id)} onFavourite={() => onFavourite(l.id)} />
          ))}
        </div>
      )}
      {filtersActive(filters) && results.length > 0 ? (
        <p className={css.clearRow}>
          <button type="button" className={css.linkBtn} onClick={() => setFilters(DEFAULT_FILTERS)}>
            Clear all filters
          </button>
        </p>
      ) : null}
    </section>
  );
}
