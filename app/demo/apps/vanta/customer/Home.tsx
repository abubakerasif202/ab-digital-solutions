"use client";

import { aud } from "../../../_shared/format";
import { Stage3D } from "../art/Stage3D";
import { VANTA_COLLECTION_PHOTOS, VANTA_HERO_PHOTOS } from "../media";
import { CATEGORY_LABEL, storefrontProducts } from "../logic";
import type { Category, VantaState } from "../types";
import { ArrowIcon } from "../ui/icons";
import ui from "../ui/ui.module.css";
import { ProductCard } from "./ProductCard";
import styles from "./customer.module.css";

interface Props {
  state: VantaState;
  onOpen: (id: string) => void;
  onWish: (id: string) => void;
  onShop: (category?: Category) => void;
}

const COLLECTIONS: { category: Category; title: string; line: string; pick: string }[] = [
  { category: "audio", title: "Sound, without noise", line: "Headphones, earbuds and a speaker that fills a room.", pick: "meridian" },
  { category: "lighting", title: "Quiet light", line: "Lamps and glow that sit back and let the room speak.", pick: "orbit" },
  { category: "travel", title: "Carry less", line: "Bags and wallets built to disappear.", pick: "voyager" },
];

export function Home({ state, onOpen, onWish, onShop }: Props) {
  const products = storefrontProducts(state);
  const hero = products.find((p) => p.featured) ?? products[0];
  const featured = products.filter((p) => p.featured && p.id !== hero?.id).slice(0, 4);
  const byId = (id: string) => products.find((p) => p.id === id) ?? products[0];
  if (!hero) {
    return <div className={styles.wrap}><div className={styles.empty} style={{ marginTop: "2rem" }}><h1>The studio is restocking.</h1><p>No objects are published right now. Add one from the dashboard.</p></div></div>;
  }
  return (
    <>
      <div className={`${styles.wrap} ${styles.hero} ${styles.reveal}`}>
        <div className={styles.heroCopy}>
          <p className={ui.eyebrow}>Sydney · Designed in small batches</p>
          <h1 className={styles.heroTitle}>Objects <em>worth keeping.</em></h1>
          <p className={styles.lede}>Premium technology and lifestyle pieces, finished in graphite, silver and bone. Made to last, priced honestly, delivered across Australia.</p>
          <div className={styles.ctaRow}>
            <button type="button" className={`${ui.btn} ${ui.primary}`} onClick={() => onShop()} data-testid="hero-shop">Shop the collection <ArrowIcon /></button>
            <button type="button" className={ui.btn} onClick={() => onOpen(hero.id)}>Meet the {hero.name}</button>
          </div>
        </div>
        <div className={styles.heroStage}>
          {VANTA_HERO_PHOTOS && hero.id === "meridian" ? (
            <div className={styles.heroPhotoWrap} data-testid="hero-stage">
              <picture className={styles.heroPicture}>
                <source media="(max-width: 860px)" srcSet={VANTA_HERO_PHOTOS.mobile.srcSet ?? VANTA_HERO_PHOTOS.mobile.src} sizes="95vw" width={VANTA_HERO_PHOTOS.mobile.width} height={VANTA_HERO_PHOTOS.mobile.height} />
                <img
                  src={VANTA_HERO_PHOTOS.desktop.src} srcSet={VANTA_HERO_PHOTOS.desktop.srcSet} sizes="48vw"
                  alt={VANTA_HERO_PHOTOS.desktop.alt}
                  width={VANTA_HERO_PHOTOS.desktop.width}
                  height={VANTA_HERO_PHOTOS.desktop.height}
                  fetchPriority="high"
                  decoding="sync"
                  className={styles.heroPhotoImg} style={{ objectPosition: "92% center" }}
                />
              </picture>
              <div className={styles.heroPhotoScrim} aria-hidden="true" />
            </div>
          ) : (
            <Stage3D productId={hero.id} form={hero.form} colour={hero.colourways[0]} priority interactive turntable depth={5} testId="hero-stage" />
          )}
          <div className={styles.heroMeta}>
            <div><p className={styles.heroName}>{hero.name}</p><p className={ui.mono} style={{ fontSize: "0.8125rem", color: "var(--v-silver)" }}>{aud(hero.basePrice)}</p></div>
            <button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => onOpen(hero.id)}>View</button>
          </div>
        </div>
      </div>

      <div className={styles.strip} role="list">
        <div role="listitem"><b>Free shipping over $150</b><span>Standard, tracked, Australia-wide</span></div>
        <div role="listitem"><b>30-day returns</b><span>Changed your mind? Send it back</span></div>
        <div role="listitem"><b>Two-year warranty</b><span>On every object we make</span></div>
        <div role="listitem"><b>GST included</b><span>The price you see is the price you pay</span></div>
      </div>

      <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="col-h">
        <div className={styles.sectionHead}><h2 id="col-h">Three ways <em>in</em></h2></div>
        <div className={styles.collections}>
          {COLLECTIONS.map((c) => {
            const p = byId(c.pick);
            const lifestyle = VANTA_COLLECTION_PHOTOS[c.category];
            return (
              <button key={c.category} type="button" className={styles.collection} onClick={() => onShop(c.category)} data-testid={`collection-${c.category}`}>
                <span className={styles.art} aria-hidden="true">
                  {lifestyle ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={lifestyle.src} srcSet={lifestyle.srcSet} sizes="auto, 33vw" alt="" width={lifestyle.width} height={lifestyle.height} loading="lazy" decoding="async" className={styles.collectionImg} />
                      <span className={styles.collectionScrim} />
                    </>
                  ) : (
                    <Stage3D productId={p.id} form={p.form} colour={p.colourways[0]} depth={1} />
                  )}
                </span>
                <h3>{c.title}</h3>
                <p>{c.line} {CATEGORY_LABEL[c.category]}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="feat-h">
        <div className={styles.sectionHead}>
          <h2 id="feat-h">Featured <em>this month</em></h2>
          <button type="button" className={ui.btn} onClick={() => onShop()}>See everything</button>
        </div>
        <div className={styles.grid}>
          {featured.map((p) => <ProductCard key={p.id} product={p} wished={state.wishlist.includes(p.id)} onOpen={onOpen} onWish={onWish} />)}
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section}`} aria-label="Our approach">
        <div className={styles.editorial}>
          <blockquote>“A good object is the one you stop noticing, and never want to replace.”</blockquote>
          <p>Every VANTA piece is designed in Sydney, prototyped in small runs and tested until it stops being interesting. We would rather ship fewer things, finished properly, than a catalogue nobody remembers. Look closer: every product on this site turns, tilts and recolours.</p>
        </div>
      </section>
    </>
  );
}
