"use client";

import { useState } from "react";
import { AUREL_LISTING_PHOTOS } from "../media";
import { ListingImage, shotLabel } from "../art/ListingImage";
import type { Listing } from "../types";
import { Dialog } from "../ui/Dialog";
import css from "./property.module.css";

export function Gallery({ listing }: { listing: Listing }) {
  const extras = (["bathroom", "aerial"] as const).filter((kind) => AUREL_LISTING_PHOTOS[listing.id]?.[kind] && !listing.art.shots.includes(kind));
  const shots = [...listing.art.shots, ...extras];
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const go = (n: number) => setIndex((i) => (i + n + shots.length) % shots.length);
  const label = (i: number) => `${listing.address}: ${shotLabel(shots[i])}`;

  return (
    <div className={css.gallery} role="region" aria-roledescription="carousel" aria-label={`Photographs of ${listing.address}`}>
      <div className={css.stage}>
        {shots.map((shot, i) => (
          <div key={shot} className={`${css.slide} ${i === index ? css.slideOn : ""}`} aria-hidden={i !== index}>
            <ListingImage listingId={listing.id} art={listing.art} shot={shot} priority={i === 0} label={i === index ? label(i) : undefined} className={css.slideImg} />
          </div>
        ))}
        <button type="button" className={css.stageOpen} onClick={() => setLightbox(true)} data-testid="gallery-open" aria-label={`Enlarge photograph ${index + 1} of ${shots.length}`} />
        <button type="button" className={`${css.arrow} ${css.arrowPrev}`} onClick={() => go(-1)} aria-label="Previous photograph" data-testid="gallery-prev">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        </button>
        <button type="button" className={`${css.arrow} ${css.arrowNext}`} onClick={() => go(1)} aria-label="Next photograph" data-testid="gallery-next">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        </button>
        <p className={css.caption} role="status" aria-live="polite">
          {shotLabel(shots[index])} &middot; {index + 1} / {shots.length}
        </p>
      </div>
      <ul className={css.thumbs} aria-label="Choose a photograph">
        {shots.map((shot, i) => (
          <li key={shot}>
            <button type="button" className={`${css.thumb} ${i === index ? css.thumbOn : ""}`} onClick={() => setIndex(i)} aria-label={`Show ${shotLabel(shot)}`} aria-current={i === index} data-testid={`gallery-thumb-${i}`}>
              <ListingImage listingId={listing.id} art={listing.art} shot={shot} className={css.thumbImg} />
            </button>
          </li>
        ))}
      </ul>
      {lightbox ? (
        <Dialog title={`${listing.address} photographs`} variant="full" hideTitle onClose={() => setLightbox(false)} testId="lightbox">
          <div
            className={css.lightbox}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") go(1);
              if (e.key === "ArrowLeft") go(-1);
            }}
          >
            <div className={css.lightStage}>
              <ListingImage listingId={listing.id} art={listing.art} shot={shots[index]} priority label={label(index)} className={css.lightImg} />
            </div>
            <div className={css.lightBar}>
              <button type="button" className={css.lightBtn} onClick={() => go(-1)} data-testid="lightbox-prev">
                Previous
              </button>
              <p role="status" aria-live="polite">
                {shotLabel(shots[index])} &middot; {index + 1} of {shots.length}
              </p>
              <button type="button" className={css.lightBtn} onClick={() => go(1)} data-testid="lightbox-next">
                Next
              </button>
            </div>
            <p className={css.lightHint}>Use the left and right arrow keys to move between photographs, Escape to close.</p>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
