"use client";

import { serviceStatus, HOURS, clockLabel, dayName } from "../time";
import { patchUi, store } from "../store";
import { useApp } from "../ctx";
import { DishArt } from "../ui/DishArt";
import { useNow } from "../../../_shared/hooks";
import { cx } from "../../../_shared/format";
import { DishCard } from "./Menu";
import s from "../ui/shared.module.css";
import c from "./customer.module.css";
import m from "./menu.module.css";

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

export function Home() {
  const state = store.use();
  const { onViewChange } = useApp();
  const featured = state.menu.filter((d) => d.cat === "fire" || d.cat === "share").slice(0, 4);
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
          <DishArt kind="meat" id="hero" />
          <div className={c.floatCard}>
            <strong>Dry-aged ribeye</strong>
            Cooked on the open grill, finished with charred rosemary butter.
          </div>
        </div>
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
      <ul className={m.grid} style={{ listStyle: "none", margin: 0, padding: 0 }}>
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
