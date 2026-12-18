"use client";

import { useEffect, useId, useState } from "react";
import { ListingImage } from "../art/ListingImage";
import { AUREL_HERO } from "../media";
import { useReducedMotion } from "../../../_shared/hooks";
import { PRICE_OPTIONS, suggest, type Filters } from "../search";
import type { Listing } from "../types";
import css from "./customer.module.css";

interface Props {
  slides: Listing[];
  all: Listing[];
  filters: Filters;
  onSearch: (next: Filters) => void;
}

const priceLabel = (n: number) => `$${n / 1_000_000}M`;

export function Hero({ slides, all, filters, onSearch }: Props) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [query, setQuery] = useState(filters.query);
  const [type, setType] = useState(filters.type);
  const [maxPrice, setMaxPrice] = useState(filters.maxPrice);
  const [beds, setBeds] = useState(filters.beds);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const options = open ? suggest(all, query) : [];

  useEffect(() => {
    if (reduced || slides.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 7000);
    return () => clearInterval(timer);
  }, [reduced, slides.length]);

  function submit(chosen?: string) {
    const q = chosen ?? query;
    const suburbMatch = all.find((l) => l.suburb.toLowerCase() === q.trim().toLowerCase());
    onSearch({ ...filters, query: suburbMatch ? "" : q, suburbs: suburbMatch ? [suburbMatch.suburb] : [], type, maxPrice, beds });
  }

  return (
    <section className={css.hero} aria-labelledby="hero-title">
      <div className={css.heroStage} aria-hidden="true">
        {slides.map((s, i) => (
          <div key={s.id} className={`${css.heroSlide} ${i === index ? css.heroSlideOn : ""} ${reduced ? css.still : ""}`}>
            {i === 0 && AUREL_HERO ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={AUREL_HERO.src}
                srcSet={AUREL_HERO.srcSet}
                sizes="100vw"
                alt=""
                width={AUREL_HERO.width}
                height={AUREL_HERO.height}
                fetchPriority="high"
                className={css.heroImg}
                style={{ objectFit: "cover", objectPosition: "58% center" }}
              />
            ) : (
              <ListingImage listingId={s.id} art={s.art} shot="exterior" priority={i === 0} className={css.heroImg} />
            )}
          </div>
        ))}
        <div className={css.heroScrim} />
      </div>
      <div className={css.heroInner}>
        <p className={css.eyebrow}>AUREL Property Group &middot; Sydney</p>
        <h1 id="hero-title" className={css.heroTitle}>
          Architecture, <em>inhabited.</em>
        </h1>
        <p className={css.heroLead}>Residences chosen for their light, proportion and position, sold by agents who know every street.</p>
        <form
          className={css.searchBar}
          role="search"
          aria-label="Search properties"
          onSubmit={(e) => {
            e.preventDefault();
            setOpen(false);
            submit();
          }}
        >
          <div className={css.searchField}>
            <label htmlFor={`${listId}-q`}>Suburb or street</label>
            <input
              id={`${listId}-q`}
              type="text"
              role="combobox"
              aria-expanded={options.length > 0}
              aria-controls={`${listId}-list`}
              aria-autocomplete="list"
              aria-activedescendant={active >= 0 ? `${listId}-o${active}` : undefined}
              autoComplete="off"
              placeholder="Mosman, Vaucluse, Bondi..."
              value={query}
              data-testid="hero-search-input"
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
                setActive(-1);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" && options.length) {
                  e.preventDefault();
                  setActive((a) => (a + 1) % options.length);
                } else if (e.key === "ArrowUp" && options.length) {
                  e.preventDefault();
                  setActive((a) => (a <= 0 ? options.length - 1 : a - 1));
                } else if (e.key === "Enter" && active >= 0 && options[active]) {
                  e.preventDefault();
                  setQuery(options[active]);
                  setOpen(false);
                  submit(options[active]);
                } else if (e.key === "Escape" && open) {
                  e.stopPropagation();
                  setOpen(false);
                }
              }}
            />
            {options.length > 0 ? (
              <ul id={`${listId}-list`} role="listbox" aria-label="Suggestions" className={css.suggest}>
                {options.map((o, i) => (
                  <li
                    key={o}
                    id={`${listId}-o${i}`}
                    role="option"
                    aria-selected={i === active}
                    className={i === active ? css.suggestOn : undefined}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setQuery(o);
                      setOpen(false);
                      submit(o);
                    }}
                  >
                    {o}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className={css.searchField}>
            <label htmlFor={`${listId}-t`}>Type</label>
            <select id={`${listId}-t`} value={type} onChange={(e) => setType(e.target.value)} data-testid="hero-type">
              <option value="any">Any type</option>
              <option value="house">House</option>
              <option value="apartment">Apartment</option>
              <option value="penthouse">Penthouse</option>
              <option value="terrace">Terrace</option>
              <option value="waterfront">Waterfront</option>
            </select>
          </div>
          <div className={css.searchField}>
            <label htmlFor={`${listId}-p`}>Up to</label>
            <select id={`${listId}-p`} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} data-testid="hero-price">
              <option value={0}>Any price</option>
              {PRICE_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {priceLabel(p)}
                </option>
              ))}
            </select>
          </div>
          <div className={css.searchField}>
            <label htmlFor={`${listId}-b`}>Bedrooms</label>
            <select id={`${listId}-b`} value={beds} onChange={(e) => setBeds(Number(e.target.value))} data-testid="hero-beds">
              <option value={0}>Any</option>
              {[2, 3, 4, 5].map((b) => (
                <option key={b} value={b}>
                  {b}+
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className={css.searchGo} data-testid="hero-search-submit">
            Search
          </button>
        </form>
      </div>
    </section>
  );
}
