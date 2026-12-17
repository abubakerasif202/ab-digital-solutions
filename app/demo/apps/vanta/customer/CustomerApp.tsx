"use client";

import { useEffect, useState } from "react";
import { useApp } from "../ctx";
import { DEFAULT_FILTERS } from "../logic";
import { patch } from "../store";
import type { Category, VantaState } from "../types";
import { BagIcon, HeartIcon, SearchIcon } from "../ui/icons";
import ui from "../ui/ui.module.css";
import { CartDrawer } from "./CartDrawer";
import { Checkout } from "./Checkout";
import { Confirmation } from "./Confirmation";
import { Home } from "./Home";
import { ProductPage } from "./ProductPage";
import { Shop } from "./Shop";
import { Track } from "./Track";
import { Wishlist } from "./Wishlist";
import type { CustomerNav } from "./route";
import styles from "./customer.module.css";

const NAV: { label: string; cat?: Category; route?: "home" | "wishlist" | "track" }[] = [
  { label: "Collection" }, { label: "Audio", cat: "audio" }, { label: "Wearables", cat: "wearables" }, { label: "Desk", cat: "desk" },
  { label: "Travel", cat: "travel" }, { label: "Home", cat: "home" }, { label: "Lighting", cat: "lighting" },
];

export function CustomerApp({ state, nav }: { state: VantaState; nav: CustomerNav }) {
  const { route, setRoute, filters, setFilters, method, setMethod } = nav;
  const { track, goAdmin } = useApp();
  const [cartOpen, setCartOpen] = useState(false);

  const routeKey = route.name === "product" ? `product:${route.id}` : route.name;
  useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); }, [routeKey]);

  const cartCount = state.cart.reduce((n, l) => n + l.qty, 0);
  const toggleWish = (id: string) => {
    const has = state.wishlist.includes(id);
    patch((s) => ({ ...s, wishlist: has ? s.wishlist.filter((w) => w !== id) : [...s.wishlist, id] }));
    if (!has) track("feature", "wishlist");
  };
  const toShop = (category?: Category) => { setFilters({ ...DEFAULT_FILTERS, category: category ?? "all" }); setRoute({ name: "shop" }); if (category) track("feature", "filter"); };
  const open = (id: string) => setRoute({ name: "product", id });
  const currentCat = route.name === "shop" ? filters.category : null;

  return (
    <>
      <header className={styles.header}>
        <button type="button" className={styles.brand} onClick={() => setRoute({ name: "home" })} aria-label="VANTA Objects, home">VANTA</button>
        <nav className={styles.nav} aria-label="Categories">
          {NAV.map((n) => (
            <button key={n.label} type="button" className={styles.navBtn} aria-current={(n.cat ? currentCat === n.cat : route.name === "shop" && filters.category === "all") ? "page" : undefined}
              onClick={() => toShop(n.cat)} data-testid={`nav-${n.cat ?? "all"}`}>{n.label}</button>
          ))}
          <button type="button" className={styles.navBtn} aria-current={route.name === "track" ? "page" : undefined} onClick={() => setRoute({ name: "track", id: null })} data-testid="nav-track">Track order</button>
        </nav>
        <div className={styles.tools}>
          <form className={styles.search} role="search" onSubmit={(e) => { e.preventDefault(); setRoute({ name: "shop" }); }}>
            <label className={ui.srOnly} htmlFor="vanta-search">Search products</label>
            <input id="vanta-search" type="search" value={filters.query} placeholder="Search" autoComplete="off" data-testid="search-input"
              onChange={(e) => { setFilters({ ...filters, query: e.target.value }); if (route.name !== "shop") setRoute({ name: "shop" }); track("feature", "search"); }} />
            <span className={ui.iconBtn} aria-hidden="true" style={{ width: 36, height: 36 }}><SearchIcon /></span>
          </form>
          <button type="button" className={ui.iconBtn} onClick={() => setRoute({ name: "wishlist" })} aria-label={`Wishlist, ${state.wishlist.length} saved`} data-testid="wishlist-link">
            <HeartIcon filled={state.wishlist.length > 0} />{state.wishlist.length ? <span className={ui.count} data-testid="wishlist-count">{state.wishlist.length}</span> : null}
          </button>
          <button type="button" className={ui.iconBtn} onClick={() => setCartOpen(true)} aria-label={`Cart, ${cartCount} items`} data-testid="cart-button">
            <BagIcon />{cartCount ? <span className={ui.count} data-testid="cart-count">{cartCount}</span> : <span className={ui.srOnly} data-testid="cart-count">0</span>}
          </button>
        </div>
      </header>

      <main className={styles.main} id="vanta-main" tabIndex={-1}>
        {route.name === "home" ? <Home state={state} onOpen={open} onWish={toggleWish} onShop={toShop} /> : null}
        {route.name === "shop" ? <Shop state={state} filters={filters} onFilters={setFilters} onOpen={open} onWish={toggleWish} /> : null}
        {route.name === "product" ? <ProductPage state={state} productId={route.id} onOpen={open} onBack={() => setRoute({ name: "shop" })} onWish={toggleWish} onCart={() => setCartOpen(true)} /> : null}
        {route.name === "wishlist" ? <Wishlist state={state} onOpen={open} onWish={toggleWish} onShop={() => toShop()} onCart={() => setCartOpen(true)} /> : null}
        {route.name === "checkout" ? <Checkout state={state} method={method} onMethod={setMethod} onShop={() => toShop()} onPlaced={(id) => setRoute({ name: "confirmation", id })} /> : null}
        {route.name === "confirmation" ? <Confirmation state={state} orderId={route.id} onTrack={(id) => setRoute({ name: "track", id })} onShop={() => toShop()} /> : null}
        {route.name === "track" ? <Track key={route.id ?? "none"} state={state} focusId={route.id} /> : null}
        <div className={styles.wrap}>
          <footer className={styles.footer}>
            <span>VANTA Objects is a fictional store built as a demonstration. No payment is taken and nothing is shipped.</span>
            <button type="button" className={ui.link} onClick={goAdmin}>Business dashboard</button>
          </footer>
        </div>
      </main>

      <CartDrawer open={cartOpen} state={state} method={method} onMethod={setMethod} onClose={() => setCartOpen(false)} onShop={() => toShop()}
        onCheckout={() => { setCartOpen(false); setRoute({ name: "checkout" }); }} />
    </>
  );
}
