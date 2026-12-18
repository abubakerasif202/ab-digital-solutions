"use client";

import { useState } from "react";
import { audWhole } from "../../../_shared/format";
import { ListingImage } from "../art/ListingImage";
import { priceText } from "../search";
import type { AurelState, Listing } from "../types";
import { ListingCard } from "./ListingCard";
import css from "./customer.module.css";

interface Props {
  state: AurelState;
  onOpen: (id: string) => void;
  onFavourite: (id: string) => void;
  onBrowse: () => void;
  onFeature: (id: string) => void;
}

const ROWS: { label: string; get: (l: Listing) => string }[] = [
  { label: "Price", get: (l) => priceText(l) },
  { label: "Bedrooms", get: (l) => String(l.beds) },
  { label: "Bathrooms", get: (l) => String(l.baths) },
  { label: "Parking", get: (l) => String(l.cars) },
  { label: "Internal area", get: (l) => `${l.area} m\u00b2` },
  { label: "Land", get: (l) => (l.land ? `${l.land} m\u00b2` : "Strata") },
  { label: "Price per m\u00b2 internal", get: (l) => audWhole(Math.round(l.price / l.area)) },
  { label: "Sale method", get: (l) => (l.method === "auction" ? "Auction" : l.method === "offers" ? "Offers" : "Price guide") },
];

export function Saved({ state, onOpen, onFavourite, onBrowse, onFeature }: Props) {
  const saved = state.listings.filter((l) => state.favourites.includes(l.id));
  const [picked, setPicked] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const chosen = saved.filter((l) => picked.includes(l.id));

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 3 ? [...p, id] : p));
  }

  return (
    <section className={css.section} aria-labelledby="saved-title">
      <header className={css.pageHead}>
        <p className={css.eyebrowDark}>Your shortlist</p>
        <h1 id="saved-title" className={css.pageTitle}>
          Saved <em>residences</em>
        </h1>
      </header>
      {saved.length === 0 ? (
        <div className={css.empty} data-testid="saved-empty">
          <h2>Nothing saved yet</h2>
          <p>Tap the heart on any property to keep it here. Your list is stored in this browser.</p>
          <button type="button" className={css.primary} onClick={onBrowse}>
            Browse properties
          </button>
        </div>
      ) : (
        <>
          <div className={css.resultsBar}>
            <p className={css.count} role="status" aria-live="polite" data-testid="saved-count">
              {saved.length} saved &middot; {chosen.length} selected to compare (up to 3)
            </p>
            <button
              type="button"
              className={css.primary}
              disabled={chosen.length < 2}
              onClick={() => {
                setComparing(true);
                onFeature("compare");
              }}
              data-testid="compare-open"
            >
              Compare selected
            </button>
          </div>
          {comparing && chosen.length >= 2 ? (
            <div className={css.compare} data-testid="compare-table">
              <div className={css.compareScroll}>
                <table>
                  <caption>Side by side comparison of {chosen.length} properties</caption>
                  <thead>
                    <tr>
                      <th scope="col">
                        <span className={css.srOnly}>Feature</span>
                      </th>
                      {chosen.map((l) => (
                        <th key={l.id} scope="col">
                          <ListingImage listingId={l.id} art={l.art} shot="exterior" className={css.compareImg} />
                          <button type="button" className={css.linkBtn} onClick={() => onOpen(l.id)}>
                            {l.address}, {l.suburb}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ROWS.map((r) => (
                      <tr key={r.label}>
                        <th scope="row">{r.label}</th>
                        {chosen.map((l) => (
                          <td key={l.id}>{r.get(l)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button type="button" className={css.linkBtn} onClick={() => setComparing(false)}>
                Close comparison
              </button>
            </div>
          ) : null}
          <div className={css.grid}>
            {saved.map((l) => (
              <ListingCard
                key={l.id}
                listing={l}
                agent={state.agents.find((a) => a.id === l.agentId)}
                layout="grid"
                favourite
                onOpen={() => onOpen(l.id)}
                onFavourite={() => {
                  setPicked((p) => p.filter((x) => x !== l.id));
                  onFavourite(l.id);
                }}
                compare={{ checked: picked.includes(l.id), disabled: picked.length >= 3, onChange: () => toggle(l.id) }}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
