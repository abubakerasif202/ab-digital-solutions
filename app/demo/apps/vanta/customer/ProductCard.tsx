"use client";

import { aud } from "../../../_shared/format";
import { Stage3D } from "../art/Stage3D";
import { isOnSale, productStock, stockState } from "../logic";
import type { Product } from "../types";
import { HeartIcon } from "../ui/icons";
import ui from "../ui/ui.module.css";
import styles from "./customer.module.css";

interface Props {
  product: Product;
  wished: boolean;
  onOpen: (id: string) => void;
  onWish: (id: string) => void;
}

export function ProductCard({ product: p, wished, onOpen, onWish }: Props) {
  const state = stockState(p);
  const units = productStock(p);
  return (
    <article className={styles.card} data-testid={`product-card-${p.id}`}>
      <button type="button" className={styles.cardMain} onClick={() => onOpen(p.id)} aria-label={`${p.name}, ${aud(p.basePrice)}${state === "out" ? ", sold out" : ""}`}>
        <Stage3D productId={p.id} form={p.form} colour={p.colourways[0]} view={0} depth={2} />
        <span className={styles.cardBody}>
          <span className={styles.cardName}>{p.name}</span>
          <span className={styles.cardTag}>{p.tagline}</span>
          <span className={styles.price}>
            <span>{aud(p.basePrice)}</span>
            {isOnSale(p) ? <span className={styles.was}>{aud(p.compareAt ?? 0)}</span> : null}
          </span>
          <span className={styles.dots} aria-hidden="true">
            {p.colourways.map((c) => <i key={c.id} style={{ background: c.hex }} />)}
          </span>
        </span>
      </button>
      <div className={styles.cardChips}>
        {isOnSale(p) ? <span className={`${ui.badge} ${ui.badgeSolid}`}>Sale</span> : null}
        {state === "out" ? <span className={`${ui.badge} ${ui.badgeSignal}`}>Sold out</span> : state === "low" ? <span className={`${ui.badge} ${ui.badgeSignal}`}>Only {units} left</span> : null}
      </div>
      <button
        type="button"
        className={`${ui.iconBtn} ${styles.heart}`}
        aria-pressed={wished}
        aria-label={wished ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
        onClick={() => onWish(p.id)}
        data-testid={`wish-${p.id}`}
      >
        <HeartIcon filled={wished} />
      </button>
    </article>
  );
}
