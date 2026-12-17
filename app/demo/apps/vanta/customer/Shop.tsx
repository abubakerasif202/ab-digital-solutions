"use client";

import { useMemo, useState } from "react";
import { useApp } from "../ctx";
import { CATEGORIES, CATEGORY_LABEL, DEFAULT_FILTERS, PALETTE, filterProducts, soldCounts, sortProducts, storefrontProducts } from "../logic";
import type { ShopFilters, SortKey } from "../logic";
import type { VantaState } from "../types";
import ui from "../ui/ui.module.css";
import { ProductCard } from "./ProductCard";
import styles from "./customer.module.css";

interface Props {
  state: VantaState;
  filters: ShopFilters;
  onFilters: (f: ShopFilters) => void;
  onOpen: (id: string) => void;
  onWish: (id: string) => void;
}

const SORTS: [SortKey, string][] = [["featured", "Featured"], ["best", "Best selling"], ["newest", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"]];

export function Shop({ state, filters, onFilters, onOpen, onWish }: Props) {
  const { track } = useApp();
  const [sort, setSort] = useState<SortKey>("featured");
  const [open, setOpen] = useState(false);
  const active = useMemo(() => storefrontProducts(state), [state]);
  const results = useMemo(() => sortProducts(filterProducts(active, filters), sort, soldCounts(state.orders)), [active, filters, sort, state.orders]);
  const maxPrice = useMemo(() => Math.ceil(Math.max(100, ...active.map((p) => p.basePrice)) / 50) * 50, [active]);
  const change = (patch: Partial<ShopFilters>, id: string) => { onFilters({ ...filters, ...patch }); track("feature", id); };
  const dirty = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);
  const colours = PALETTE.filter((c) => active.some((p) => p.colourways.some((x) => x.id === c.id)));
  const upper = filters.max >= 1000 ? maxPrice : filters.max;

  return (
    <div className={`${styles.wrap} ${styles.reveal}`}>
      <div className={styles.shopHead}>
        <p className={ui.eyebrow}>The collection</p>
        <h1>Objects, <em className={ui.serif}>considered.</em></h1>
      </div>
      <div className={styles.shopGrid}>
        <aside className={styles.filters} data-open={open} aria-label="Filters" id="shop-filters">
          <fieldset className={styles.filterGroup}>
            <legend>Category</legend>
            <div className={styles.chips}>
              <button type="button" className={ui.chip} aria-pressed={filters.category === "all"} onClick={() => change({ category: "all" }, "filter")} data-testid="cat-all">All</button>
              {CATEGORIES.map((c) => (
                <button key={c} type="button" className={ui.chip} aria-pressed={filters.category === c} onClick={() => change({ category: c }, "filter")} data-testid={`cat-${c}`}>{CATEGORY_LABEL[c]}</button>
              ))}
            </div>
          </fieldset>
          <fieldset className={styles.filterGroup}>
            <legend>Price (AUD)</legend>
            <div className={styles.rangeRow}>
              <label className={ui.field}><span className={ui.label}>Min</span>
                <input className={ui.input} type="number" inputMode="numeric" min={0} max={maxPrice} value={filters.min || ""} placeholder="0" data-testid="price-min"
                  onChange={(e) => change({ min: Math.max(0, Number(e.target.value) || 0) }, "filter")} />
              </label>
              <label className={ui.field}><span className={ui.label}>Max</span>
                <input className={ui.input} type="number" inputMode="numeric" min={0} value={filters.max >= 1000 ? "" : filters.max} placeholder={String(upper)} data-testid="price-max"
                  onChange={(e) => change({ max: Number(e.target.value) > 0 ? Number(e.target.value) : 1000 }, "filter")} />
              </label>
            </div>
          </fieldset>
          <fieldset className={styles.filterGroup}>
            <legend>Colour</legend>
            <div className={styles.swatches}>
              <button type="button" className={ui.chip} aria-pressed={filters.colour === "all"} onClick={() => change({ colour: "all" }, "filter")}>Any</button>
              {colours.map((c) => (
                <button key={c.id} type="button" className={styles.swatch} aria-pressed={filters.colour === c.id} aria-label={c.name} title={c.name} onClick={() => change({ colour: c.id }, "filter")} data-testid={`colour-${c.id}`}>
                  <i style={{ background: c.hex }} />
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className={styles.filterGroup}>
            <legend>Availability</legend>
            <label className={styles.check}><input type="checkbox" checked={filters.inStockOnly} onChange={(e) => change({ inStockOnly: e.target.checked }, "filter")} data-testid="in-stock-only" /> In stock only</label>
            <label className={styles.check}><input type="checkbox" checked={filters.onSaleOnly} onChange={(e) => change({ onSaleOnly: e.target.checked }, "filter")} data-testid="on-sale-only" /> On sale</label>
          </fieldset>
          <button type="button" className={`${ui.btn} ${ui.small}`} disabled={!dirty} onClick={() => onFilters(DEFAULT_FILTERS)} data-testid="clear-filters">Clear all filters</button>
          {!dirty ? <p className={ui.hint}>No filters are applied.</p> : null}
        </aside>

        <section aria-label="Products">
          <div className={styles.toolbar}>
            <p className={styles.count} role="status" aria-live="polite" data-testid="result-count">{results.length} {results.length === 1 ? "object" : "objects"}</p>
            <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap" }}>
              <button type="button" className={`${ui.btn} ${ui.small} ${styles.filterToggle}`} aria-expanded={open} aria-controls="shop-filters" onClick={() => setOpen((v) => !v)}>{open ? "Hide filters" : "Filters"}</button>
              <label className={ui.field} style={{ gridAutoFlow: "column", alignItems: "center", gap: "0.6rem" }}>
                <span className={ui.label}>Sort</span>
                <select className={ui.select} style={{ width: "auto", minHeight: 44 }} value={sort} onChange={(e) => { setSort(e.target.value as SortKey); track("feature", "sort"); }} data-testid="sort">
                  {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
            </div>
          </div>
          {results.length ? (
            <div className={styles.grid}>
              {results.map((p) => <ProductCard key={p.id} product={p} wished={state.wishlist.includes(p.id)} onOpen={onOpen} onWish={onWish} />)}
            </div>
          ) : (
            <div className={styles.empty} data-testid="empty-results">
              <h2>Nothing matches that.</h2>
              <p>{filters.query ? `No objects match “${filters.query}” with these filters.` : "No objects match these filters."} Loosen a filter or start again.</p>
              <button type="button" className={`${ui.btn} ${ui.primary}`} onClick={() => onFilters(DEFAULT_FILTERS)}>Clear filters</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
