"use client";

import { aud } from "../../../_shared/format";
import { Stage3D } from "../art/Stage3D";
import { useApp } from "../ctx";
import { addToCart, productStock, variantStock } from "../logic";
import { patch } from "../store";
import type { VantaState } from "../types";
import ui from "../ui/ui.module.css";
import styles from "./customer.module.css";

interface Props {
  state: VantaState;
  onOpen: (id: string) => void;
  onWish: (id: string) => void;
  onShop: () => void;
  onCart: () => void;
}

export function Wishlist({ state, onOpen, onWish, onShop, onCart }: Props) {
  const { track, notify } = useApp();
  const items = state.wishlist.map((id) => state.products.find((p) => p.id === id && p.status === "active")).filter((p): p is NonNullable<typeof p> => Boolean(p));

  const moveToCart = (id: string) => {
    const p = state.products.find((x) => x.id === id);
    if (!p) return;
    const v = p.colourways.flatMap((c) => p.options.map((o) => ({ c, o }))).find(({ c, o }) => variantStock(p, c.id, o.id) > 0);
    if (!v) { notify(`${p.name} is sold out in every variant.`, "signal"); return; }
    patch((s) => ({
      ...s,
      cart: addToCart(s.cart, { productId: p.id, colourId: v.c.id, optionId: v.o.id, qty: 1 }, variantStock(p, v.c.id, v.o.id)),
      wishlist: s.wishlist.filter((w) => w !== id),
    }));
    track("feature", "add-to-cart");
    notify(`${p.name} (${v.c.name}) moved to your cart.`);
    onCart();
  };

  return (
    <div className={`${styles.wrap} ${styles.reveal}`}>
      <div className={styles.shopHead}><p className={ui.eyebrow}>Saved for later</p><h1>Your <em className={ui.serif}>wishlist</em></h1></div>
      {items.length ? (
        <ul className={styles.grid} style={{ listStyle: "none", padding: 0, margin: 0 }} data-testid="wishlist-items">
          {items.map((p) => (
            <li key={p.id} className={styles.card}>
              <button type="button" className={styles.cardMain} onClick={() => onOpen(p.id)} aria-label={`Open ${p.name}`}>
                <Stage3D productId={p.id} form={p.form} colour={p.colourways[0]} depth={2} />
                <span className={styles.cardBody}><span className={styles.cardName}>{p.name}</span><span className={styles.price}>{aud(p.basePrice)}</span></span>
              </button>
              <div style={{ display: "flex", gap: "0.5rem", padding: "0 1.1rem 1.1rem", flexWrap: "wrap" }}>
                <button type="button" className={`${ui.btn} ${ui.primary} ${ui.small}`} disabled={productStock(p) === 0} onClick={() => moveToCart(p.id)} data-testid={`wish-to-cart-${p.id}`}>{productStock(p) === 0 ? "Sold out" : "Move to cart"}</button>
                <button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => onWish(p.id)} aria-label={`Remove ${p.name} from wishlist`}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.empty} data-testid="wishlist-empty">
          <h2>Nothing saved yet.</h2>
          <p>Tap the heart on any object to keep it here. Your wishlist stays on this device.</p>
          <button type="button" className={`${ui.btn} ${ui.primary}`} onClick={onShop}>Browse the collection</button>
        </div>
      )}
    </div>
  );
}
