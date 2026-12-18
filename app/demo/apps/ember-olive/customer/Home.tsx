"use client";

import { serviceStatus, HOURS, clockLabel, dayName } from "../time";
import { patchUi, store } from "../store";
import { useApp } from "../ctx";
import { EMBER_SCENES } from "../media";
import { useNow } from "../../../_shared/hooks";
import { cx } from "../../../_shared/format";
import { DishCard } from "./Menu";
import s from "../ui/shared.module.css";
import c from "./customer.module.css";

function Status() {
  const now = useNow();
  if (!now) return <span className={c.status}>Checking hours&hellip;</span>;
  const st = serviceStatus(now);
  return (
    <span className={c.status} data-testid="open-status">
      <span className={cx(c.dot, !st.open && c.dotClosed)} aria-hidden="true" />
      {st.open ? "Open now" : "Closed"} &middot; {st.text}
    </span>
  );
}

const ORDER = [1, 2, 3, 4, 5, 6, 0];

const FEATURED_IDS = ["d-ribeye", "d-lamb", "d-burrata", "d-prawns"] as const;

export function Home() {
  const state = store.use();
  const { onViewChange } = useApp();
  const preferred = FEATURED_IDS.map((id) => state.menu.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => Boolean(d));
  const featured = preferred.length >= 4 ? preferred : state.menu.filter((d) => d.cat === "fire" || d.cat === "share").slice(0, 4);
  return (
    <>
      <section className={c.hero} aria-labelledby="hero-h">
        <svg className={c.grain} aria-hidden="true" focusable="false">
          <filter id="eo-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
          </filter>
          <rect width="100%" height="100%" filter="url(#eo-grain)" />
        </svg>
        <div>
          <Status />
          <p className={c.eyebrow}>Wood-fired &middot; Newtown</p>
          <h1 id="hero-h" className={c.h1}>
            Fire, olive oil and <em>good company.</em>
          </h1>
          <p className={c.lede}>Modern Australian cooking over red gum and ironbark. Order for pickup or delivery across the Inner West, or book a table for tonight.</p>
          <div className={c.ctas}>
            <button type="button" className={cx(s.btn, s.ember)} onClick={() => patchUi({ tab: "menu" })} data-testid="hero-order">
              Order online
            </button>
            <button type="button" className={cx(s.btn, s.ghost)} onClick={() => patchUi({ tab: "reserve" })} data-testid="hero-book">
              Book a table
            </button>
          </div>
        </div>
        <div className={c.heroArt}>
          <picture className={c.heroPicture}>
            <source media="(max-width: 860px)" srcSet={EMBER_SCENES.heroMobile.srcSet ?? EMBER_SCENES.heroMobile.src} sizes="95vw" width={EMBER_SCENES.heroMobile.width} height={EMBER_SCENES.heroMobile.height} />
            <img
              src={EMBER_SCENES.heroDesktop.src} srcSet={EMBER_SCENES.heroDesktop.srcSet} sizes="48vw"
              alt={EMBER_SCENES.heroDesktop.alt}
              width={EMBER_SCENES.heroDesktop.width}
              height={EMBER_SCENES.heroDesktop.height}
              fetchPriority="high"
              decoding="sync"
              className={c.heroImg}
            />
          </picture>
          <div className={c.floatCard}>
            <strong>Dry-aged ribeye</strong>
            Cooked on the open grill, finished with charred rosemary butter.
          </div>
        </div>
      </section>

      <section className={c.atmosphere} aria-label="Inside Ember and Olive">
        <figure className={c.sceneCard}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={EMBER_SCENES.interiorDining.src}
            alt={EMBER_SCENES.interiorDining.alt}
            width={EMBER_SCENES.interiorDining.width}
            height={EMBER_SCENES.interiorDining.height}
            loading="lazy"
            decoding="async"
            className={c.sceneImg}
          />
          <figcaption className={c.sceneCap}>
            <strong>The dining room</strong>
            <span>Dark timber booths, sandstone brick and candlelight on Darley Lane.</span>
          </figcaption>
        </figure>
        <figure className={c.sceneCard}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={EMBER_SCENES.woodFire.src}
            srcSet={EMBER_SCENES.woodFire.srcSet} sizes="(max-width: 860px) 100vw, 50vw"
            alt={EMBER_SCENES.woodFire.alt}
            width={EMBER_SCENES.woodFire.width}
            height={EMBER_SCENES.woodFire.height}
            loading="lazy"
            decoding="async"
            className={c.sceneImg}
          />
          <figcaption className={c.sceneCap}>
            <strong>Red gum &amp; ironbark</strong>
            <span>Every steak, fish and flatbread finished over live wood embers.</span>
          </figcaption>
        </figure>
      </section>

      <section className={c.info} aria-label="Visit us">
        <div>
          <h2>Find us</h2>
          <p>41 Darley Lane, Newtown NSW 2042. A short walk from the station.</p>
        </div>
        <div>
          <h2>Hours</h2>
          <p>
            {ORDER.map((d) => {
              const h = HOURS[d];
              return (
                <span key={d} style={{ display: "block" }}>
                  {dayName(d)}: {h ? `${clockLabel(h.open)} to ${clockLabel(h.close)}` : "Closed"}
                </span>
              );
            })}
          </p>
        </div>
        <div>
          <h2>Call</h2>
          <p>02 5550 0123</p>
          <p>hello@emberandolive.example.com.au</p>
        </div>
      </section>

      <div className={c.sectionHead}>
        <h2 className={c.h2}>
          From the <em>fire</em>
        </h2>
        <button type="button" className={s.link} onClick={() => patchUi({ tab: "menu" })}>
          See the full menu
        </button>
      </div>
      <ul className={c.featured} style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {featured.map((d) => (
          <DishCard key={d.id} dish={d} />
        ))}
      </ul>

      <aside className={c.adminBand} aria-label="For restaurant owners">
        <p>
          <strong>Run the restaurant behind this site</strong>
          Place an order, then open the kitchen display and watch it arrive. Menu, stock, tables, rosters and sales are all live.
        </p>
        <button type="button" className={cx(s.btn, c.bandBtn)} onClick={() => onViewChange("admin")} data-testid="home-open-admin">
          Open in admin
        </button>
      </aside>
    </>
  );
}
