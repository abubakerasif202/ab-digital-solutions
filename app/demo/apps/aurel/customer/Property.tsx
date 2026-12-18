"use client";

import { useEffect } from "react";
import { dateTimeLabel, dayLabel } from "../dates";
import { listedSlots } from "../crm";
import { priceText, similarListings } from "../search";
import type { AurelState, Listing } from "../types";
import { Estimator } from "./Estimator";
import { Facts, ListingCard } from "./ListingCard";
import { Gallery } from "./Gallery";
import { Locality } from "./Locality";
import { AUREL_LISTING_PHOTOS } from "../media";
import css from "./property.module.css";

interface Props {
  listing: Listing;
  state: AurelState;
  now: number;
  onBack: () => void;
  onOpen: (id: string) => void;
  onFavourite: (id: string) => void;
  onBook: () => void;
  onEnquire: () => void;
  onAsk: () => void;
  onFeature: (id: string) => void;
  onView: (id: string) => void;
}

export function Property({ listing, state, now, onBack, onOpen, onFavourite, onBook, onEnquire, onAsk, onFeature, onView }: Props) {
  const agent = state.agents.find((a) => a.id === listing.agentId);
  const slots = listedSlots(state, listing, now);
  const similar = similarListings(state.listings, listing);
  const saved = state.favourites.includes(listing.id);
  const id = listing.id;

  useEffect(() => {
    onView(id);
    // Record one view per visit to a property.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <article className={css.page} aria-labelledby="prop-title">
      <div className={css.topBar}>
        <button type="button" className={css.back} onClick={onBack} data-testid="property-back">
          <span aria-hidden="true">&larr;</span> Back to results
        </button>
        <button type="button" className={`${css.saveBtn} ${saved ? css.saveOn : ""}`} aria-pressed={saved} onClick={() => onFavourite(id)} data-testid={`favourite-${id}`}>
          {saved ? "Saved" : "Save property"}
        </button>
      </div>
      <Gallery listing={listing} />
      <div className={css.cols}>
        <div className={css.main}>
          <p className={css.suburb}>{listing.suburb}</p>
          <h1 id="prop-title" className={css.title}>
            {listing.address}
          </h1>
          <p className={css.price}>
            {priceText(listing)}
            {listing.status !== "live" ? <span className={css.statusPill}>{listing.status === "under-offer" ? "Under offer" : "Sold"}</span> : null}
          </p>
          <Facts l={listing} />
          <h2 className={css.h2}>{listing.headline}</h2>
          <p className={css.body}>{listing.description}</p>
          <h3 className={css.h3}>Features</h3>
          <ul className={css.features}>
            {listing.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        <aside className={css.side} aria-label="Agent and inspections">
          {agent ? (
            <section className={css.agent} aria-labelledby="agent-title">
              <span className={css.avatar} style={{ background: agent.colour }} aria-hidden="true">
                {agent.initials}
              </span>
              <div>
                <h2 id="agent-title" className={css.agentName}>
                  {agent.name}
                </h2>
                <p className={css.agentRole}>{agent.role}</p>
                <p className={css.agentContact}>
                  {agent.phone}
                  <br />
                  {agent.email}
                </p>
              </div>
            </section>
          ) : null}
          <div className={css.ctaStack}>
            <button type="button" className={css.ctaPrimary} onClick={onBook} data-testid="book-inspection">
              Book an inspection
            </button>
            <button type="button" className={css.ctaGhost} onClick={onEnquire} data-testid="enquire">
              Enquire about this property
            </button>
            <button type="button" className={css.ctaGhost} onClick={onAsk} data-testid="ask-agent">
              Ask {agent?.name.split(" ")[0] ?? "the agent"}
            </button>
          </div>
          <section aria-labelledby="times-title">
            <h2 id="times-title" className={css.h3}>
              Inspection times
            </h2>
            {slots.length === 0 ? (
              <p className={css.muted}>No open times right now. Book a private inspection instead.</p>
            ) : (
              <ul className={css.times}>
                {slots.map((s) => (
                  <li key={s.start} className={s.free ? undefined : css.timeTaken}>
                    <span>
                      {dayLabel(s.start)} <strong>{dateTimeLabel(s.start).split(",").pop()?.trim()}</strong>
                    </span>
                    <span>{s.free ? "Open" : "Fully booked"}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
      {AUREL_LISTING_PHOTOS[listing.id]?.aerial ? (
        <section aria-labelledby="aerial-title" className={css.aerialBand}>
          <h2 id="aerial-title" className={css.h2}>
            Aerial <em>perspective</em>
          </h2>
          <figure className={css.aerialFigure}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={AUREL_LISTING_PHOTOS[listing.id]!.aerial!.src}
              alt={AUREL_LISTING_PHOTOS[listing.id]!.aerial!.alt}
              width={AUREL_LISTING_PHOTOS[listing.id]!.aerial!.width}
              height={AUREL_LISTING_PHOTOS[listing.id]!.aerial!.height}
              loading="lazy"
              decoding="async"
              className={css.aerialImg}
            />
            <figcaption className={css.aerialCap}>{listing.address}, {listing.suburb} &middot; Site and outlook overview</figcaption>
          </figure>
        </section>
      ) : null}
      <Locality suburb={listing.suburb} seed={listing.art.seed} />
      <Estimator price={listing.price} onUse={() => onFeature("repayment-estimator")} />
      {similar.length > 0 ? (
        <section aria-labelledby="similar-title" className={css.similar}>
          <h2 id="similar-title" className={css.h2}>
            Similar <em>properties</em>
          </h2>
          <div className={css.simGrid}>
            {similar.map((l) => (
              <ListingCard key={l.id} listing={l} agent={state.agents.find((a) => a.id === l.agentId)} layout="grid" favourite={state.favourites.includes(l.id)} onOpen={() => onOpen(l.id)} onFavourite={() => onFavourite(l.id)} />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
