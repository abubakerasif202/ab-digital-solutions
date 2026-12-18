"use client";

import { ListingImage } from "../art/ListingImage";
import { dayLabel } from "../dates";
import { priceText } from "../search";
import type { Agent, Listing } from "../types";
import css from "./customer.module.css";

export function Facts({ l }: { l: Listing }) {
  return (
    <ul className={css.facts} aria-label="Key facts">
      <li>
        <strong>{l.beds}</strong> bed
      </li>
      <li>
        <strong>{l.baths}</strong> bath
      </li>
      <li>
        <strong>{l.cars}</strong> car
      </li>
      <li>
        <strong>{l.land > 0 ? l.land : l.area}</strong> m&sup2; {l.land > 0 ? "land" : "internal"}
      </li>
    </ul>
  );
}

export function statusBadge(l: Listing): string | null {
  if (l.status === "under-offer") return "Under offer";
  if (l.status === "sold") return "Sold";
  if (l.method === "auction" && l.auctionAt) return `Auction ${dayLabel(l.auctionAt)}`;
  return l.highlights[0] ?? null;
}

interface Props {
  listing: Listing;
  agent?: Agent;
  layout: "grid" | "list";
  favourite: boolean;
  onOpen: () => void;
  onFavourite: () => void;
  /** Compare checkbox (saved page only). */
  compare?: { checked: boolean; disabled: boolean; onChange: () => void };
}

export function ListingCard({ listing, agent, layout, favourite, onOpen, onFavourite, compare }: Props) {
  const badge = statusBadge(listing);
  return (
    <article className={`${css.card} ${layout === "list" ? css.cardList : ""}`} data-testid={`listing-card-${listing.id}`}>
      <div className={css.cardMedia}>
        <button type="button" className={css.cardOpen} onClick={onOpen} aria-label={`Open ${listing.address}, ${listing.suburb}`} data-testid={`listing-open-${listing.id}`}>
          <ListingImage listingId={listing.id} art={listing.art} shot="exterior" className={css.cardImg} />
        </button>
        {badge ? <span className={css.badge}>{badge}</span> : null}
        <button
          type="button"
          className={`${css.heart} ${favourite ? css.heartOn : ""}`}
          aria-pressed={favourite}
          aria-label={favourite ? `Remove ${listing.address} from saved` : `Save ${listing.address}`}
          onClick={onFavourite}
          data-testid={`favourite-${listing.id}`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.700 3.700 4.500 7 4.500c2 0 3.500 1.100 5 3 1.500-1.900 3-3 5-3 3.300 0 5.400 3.200 4.200 6.700-1.700 4.700-9.200 9.300-9.200 9.300Z" fill={favourite ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <div className={css.cardBody}>
        <p className={css.cardSuburb}>{listing.suburb}</p>
        <h3 className={css.cardTitle}>
          <button type="button" className={css.cardTitleBtn} onClick={onOpen}>
            {listing.address}
          </button>
        </h3>
        <p className={css.cardHeadline}>{listing.headline}</p>
        <Facts l={listing} />
        <p className={css.cardPrice}>{priceText(listing)}</p>
        {agent ? <p className={css.cardAgent}>Listed by {agent.name}</p> : null}
        {compare ? (
          <label className={css.compareBox}>
            <input type="checkbox" checked={compare.checked} disabled={compare.disabled && !compare.checked} onChange={compare.onChange} data-testid={`compare-${listing.id}`} />
            <span>Compare{compare.disabled && !compare.checked ? " (max 3)" : ""}</span>
          </label>
        ) : null}
      </div>
    </article>
  );
}
