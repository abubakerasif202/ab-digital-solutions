"use client";

import { useMemo, useState } from "react";
import { aud } from "../../../_shared/format";
import { galleryPhoto, primaryView } from "../media";
import { Stage3D, VIEWS } from "../art/Stage3D";
import { useApp } from "../ctx";
import { CATEGORY_LABEL, addToCart, isOnSale, storefrontProducts, variantPrice, variantSku, variantStock } from "../logic";
import { patch } from "../store";
import type { VantaState } from "../types";
import { HeartIcon, TruckIcon } from "../ui/icons";
import ui from "../ui/ui.module.css";
import { ProductCard } from "./ProductCard";
import styles from "./customer.module.css";

interface Props {
  state: VantaState;
  productId: string;
  onOpen: (id: string) => void;
  onBack: () => void;
  onWish: (id: string) => void;
  onCart: () => void;
}

export function ProductPage({ state, productId, onOpen, onBack, onWish, onCart }: Props) {
  const { track, notify } = useApp();
  const product = state.products.find((p) => p.id === productId && p.status === "active");
  const [pick, setPick] = useState<{ id: string; colour: string; option: string }>({ id: productId, colour: "", option: "" });
  const [view, setView] = useState(0);
  const [qty, setQty] = useState(1);
  const related = useMemo(() => storefrontProducts(state).filter((p) => p.id !== productId && p.category === product?.category).slice(0, 3), [state, productId, product?.category]);

  if (!product) {
    return (
      <div className={styles.wrap}><div className={styles.empty} style={{ marginTop: "2rem" }}>
        <h1>That object has left the studio.</h1>
        <p>It may have been unpublished or removed from the catalogue.</p>
        <button type="button" className={`${ui.btn} ${ui.primary}`} onClick={onBack}>Back to the collection</button>
      </div></div>
    );
  }
  const fresh = pick.id === productId && pick.colour;
  const colourId = fresh ? pick.colour : product.colourways[0].id;
  const optionId = fresh ? pick.option : product.options[0].id;
  const colour = product.colourways.find((c) => c.id === colourId) ?? product.colourways[0];
  const views = VIEWS.map((item) => {
    if (item.id === "front" && primaryView(product.id, colour.id) === "studio") {
      return { ...item, label: "Studio" };
    }
    if (item.id === "angle" && galleryPhoto(product.id, colour.id, item.id)?.crop) {
      return { ...item, label: "Zoom" };
    }
    return item;
  });
  const stock = variantStock(product, colour.id, optionId);
  const price = variantPrice(product, optionId);
  const inCart = state.cart.filter((l) => l.productId === product.id && l.colourId === colour.id && l.optionId === optionId).reduce((n, l) => n + l.qty, 0);
  const room = Math.max(0, stock - inCart);
  const qtyShown = Math.min(Math.max(1, qty), Math.max(1, room));
  const wished = state.wishlist.includes(product.id);
  const setColour = (c: string) => { setPick({ id: productId, colour: c, option: optionId }); track("feature", "colour-select"); };
  const setOption = (o: string) => { setPick({ id: productId, colour: colourId, option: o }); track("feature", "variant-select"); };
  const stockState = stock === 0 ? "out" : stock <= 3 ? "low" : "ok";

  const add = () => {
    if (room < 1) return;
    patch((s) => ({ ...s, cart: addToCart(s.cart, { productId: product.id, colourId: colour.id, optionId, qty: qtyShown }, stock) }));
    track("feature", "add-to-cart");
    notify(`${product.name} added to your cart.`);
    onCart();
  };

  return (
    <div className={`${styles.wrap} ${styles.reveal}`}>
      <nav className={styles.crumbs} aria-label="Breadcrumb">
        <button type="button" className={ui.link} onClick={onBack}>Collection</button><span aria-hidden="true">/</span>
        <span>{CATEGORY_LABEL[product.category]}</span><span aria-hidden="true">/</span><span aria-current="page">{product.name}</span>
      </nav>
      <div className={styles.detail}>
        <div className={styles.gallery}>
          <div className={styles.galleryMain}>
            <Stage3D productId={product.id} form={product.form} colour={colour} view={view} priority interactive turntable depth={5} testId="detail-stage" />
          </div>
          <div className={styles.thumbs} role="group" aria-label="Product views">
            {views.map((v, i) => (
              <button key={v.id} type="button" className={styles.thumb} aria-pressed={view === i} aria-label={`${v.label} view`} onClick={() => setView(i)} data-testid={`view-${v.id}`}>
                <Stage3D productId={product.id} form={product.form} colour={colour} view={i} depth={1} />
                <span>{v.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={styles.info}>
          <p className={ui.eyebrow}>{CATEGORY_LABEL[product.category]}</p>
          <h1>{product.name}</h1>
          <p className={styles.lede}>{product.blurb}</p>
          <p className={`${styles.price} ${styles.bigPrice}`} data-testid="detail-price">
            <span>{aud(price)}</span>
            {isOnSale(product) ? <><span className={styles.was}>{aud((product.compareAt ?? 0) + (price - product.basePrice))}</span><span className={`${ui.badge} ${ui.badgeSolid}`}>Sale</span></> : null}
          </p>
          <p className={styles.sku} data-testid="detail-sku">SKU {variantSku(product, colour.id, optionId)} · GST included</p>

          <fieldset className={styles.optGroup}>
            <legend>Colour: <b>{colour.name}</b></legend>
            <div className={styles.swatches} role="radiogroup" aria-label="Colour">
              {product.colourways.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={c.id === colour.id} className={styles.swatch} aria-label={c.name} title={c.name} onClick={() => setColour(c.id)} data-testid={`variant-${c.id}`}>
                  <i style={{ background: `linear-gradient(135deg, ${c.hex}, ${c.hex2})` }} />
                </button>
              ))}
            </div>
          </fieldset>

          {product.options.length > 1 ? (
            <fieldset className={styles.optGroup}>
              <legend>{product.variationLabel}</legend>
              <div className={styles.chips} role="radiogroup" aria-label={product.variationLabel}>
                {product.options.map((o) => (
                  <button key={o.id} type="button" role="radio" aria-checked={o.id === optionId} className={ui.chip} onClick={() => setOption(o.id)} data-testid={`option-${o.id}`}>
                    {o.label}{o.delta ? ` (+${aud(o.delta)})` : ""}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          <p className={styles.stockLine} data-state={stockState} role="status" data-testid="detail-stock">
            <i className={styles.pip} />
            {stock === 0 ? "Sold out in this variant" : stock <= 3 ? `Only ${stock} left` : stock <= 8 ? `Low stock: ${stock} left` : "In stock, ships within one business day"}
          </p>

          <div className={styles.buyRow}>
            <div className={ui.stepper} role="group" aria-label="Quantity">
              <button type="button" aria-label="Decrease quantity" disabled={qtyShown <= 1} onClick={() => setQty(qtyShown - 1)}>−</button>
              <output aria-live="polite">{qtyShown}</output>
              <button type="button" aria-label="Increase quantity" disabled={qtyShown >= room} onClick={() => setQty(qtyShown + 1)}>+</button>
            </div>
            <button type="button" className={`${ui.btn} ${ui.primary} ${styles.btnGrow}`} disabled={room < 1} onClick={add} data-testid="add-to-cart">
              {stock === 0 ? "Sold out" : room < 1 ? "All available units are in your cart" : "Add to cart"}
            </button>
            <button type="button" className={ui.iconBtn} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Save to wishlist"} onClick={() => onWish(product.id)} data-testid="wish-toggle" style={wished ? { color: "var(--v-signal)" } : undefined}>
              <HeartIcon filled={wished} />
            </button>
          </div>

          <div className={styles.perks}>
            <div><TruckIcon /> Free standard shipping over $150. Express from $19.95.</div>
            <div><TruckIcon /> 30-day returns. Two-year warranty.</div>
          </div>

          <h2 className={ui.eyebrow} style={{ marginTop: "0.6rem" }}>Specifications</h2>
          <table className={styles.specs}>
            <tbody>{product.specs.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody>
          </table>
        </div>
      </div>

      {related.length ? (
        <section className={styles.section} aria-labelledby="related-h">
          <div className={styles.sectionHead}><h2 id="related-h">Pairs <em>well</em> with</h2></div>
          <div className={styles.grid}>
            {related.map((p) => <ProductCard key={p.id} product={p} wished={state.wishlist.includes(p.id)} onOpen={onOpen} onWish={onWish} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}
