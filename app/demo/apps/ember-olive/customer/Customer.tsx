"use client";

import { cartCount } from "../pricing";
import { patchUi, store, useUi } from "../store";
import type { CustomerTab } from "../store";
import { cx } from "../../../_shared/format";
import { Menu } from "./Menu";
import { Home } from "./Home";
import { Reserve } from "./Reserve";
import { Track, Confirmed } from "./Track";
import { Checkout } from "./Checkout";
import { CartDrawer } from "./CartDrawer";
import { DishSheet } from "./DishSheet";
import c from "./customer.module.css";

const NAV: { tab: CustomerTab; label: string }[] = [
  { tab: "menu", label: "Menu" },
  { tab: "reserve", label: "Reservations" },
  { tab: "track", label: "Track order" },
];

export function Customer() {
  const ui = useUi();
  const state = store.use();
  const count = cartCount(state.cart);
  const dish = state.menu.find((d) => d.id === ui.dishId);
  const editLine = state.cart.find((l) => l.id === ui.editLineId);

  const go = (tab: CustomerTab) => {
    patchUi({ tab });
    window.scrollTo({ top: 0 });
  };

  return (
    <div className={c.root} data-testid="customer-root">
      <a className={c.skip} href="#eo-main">
        Skip to content
      </a>
      <header className={c.header}>
        <button type="button" className={c.brand} onClick={() => go("home")} aria-label="Ember and Olive, home">
          Ember <em>&amp;</em> Olive
        </button>
        <nav className={c.nav} aria-label="Main">
          {NAV.map((n) => (
            <button key={n.tab} type="button" className={cx(c.navBtn, ui.tab === n.tab && c.navOn)} aria-current={ui.tab === n.tab ? "page" : undefined} onClick={() => go(n.tab)} data-testid={`nav-${n.tab}`}>
              {n.label}
            </button>
          ))}
        </nav>
        <button type="button" className={c.cartBtn} onClick={() => patchUi({ cartOpen: true })} aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`} data-testid="cart-button">
          <span className={c.cartLabel}>Cart</span>
          <span className={c.cartCount} data-testid="cart-count" aria-live="polite">
            {count}
          </span>
        </button>
      </header>
      <main id="eo-main" className={c.main} tabIndex={-1}>
        {ui.tab === "home" && <Home />}
        {ui.tab === "menu" && <Menu />}
        {ui.tab === "reserve" && <Reserve />}
        {ui.tab === "track" && <Track />}
        {ui.tab === "checkout" && <Checkout />}
        {ui.tab === "confirmed" && <Confirmed />}
      </main>
      <footer className={c.footer}>Ember &amp; Olive is a fictional restaurant used for this demo. Prices include GST.</footer>
      {ui.cartOpen && <CartDrawer />}
      {dish && <DishSheet key={`${dish.id}-${editLine?.id ?? "new"}`} dish={dish} editLine={editLine} />}
    </div>
  );
}
