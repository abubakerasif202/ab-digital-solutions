"use client";

import { useState } from "react";
import { receiveStock, setStock, topUpToPar } from "../ops";
import { stockLevel } from "../orders";
import { limitingIngredient, isSoldOut } from "../pricing";
import { store, update } from "../store";
import { useApp } from "../ctx";
import type { Ingredient } from "../types";
import { Badge } from "../ui/bits";
import { cx } from "../../../_shared/format";
import a from "./admin.module.css";
import s from "../ui/shared.module.css";

function Row({ item, blocks }: { item: Ingredient; blocks: string[] }) {
  const { track } = useApp();
  const [qty, setQty] = useState("");
  const [msg, setMsg] = useState("");
  const level = stockLevel(item);
  const pct = Math.max(0, Math.min(1, item.stock / item.par));

  function parse(): number | null {
    const n = Number(qty);
    if (qty.trim() === "" || !Number.isFinite(n) || n < 0) {
      setMsg("Enter a quantity of zero or more.");
      return null;
    }
    setMsg("");
    return n;
  }

  return (
    <li className={a.panel} data-testid={`stock-${item.id}`}>
      <div className={a.bar}>
        <strong>{item.name}</strong>
        <div className={a.track} role="img" aria-label={`${item.stock} of ${item.par} ${item.unit}`}>
          <div className={cx(a.fill, level === "low" && a.fillLow, (level === "critical" || level === "out") && a.fillCrit)} style={{ width: `${pct * 100}%` }} />
        </div>
        <span className={a.mono}>
          {item.stock} / {item.par} {item.unit}
        </span>
      </div>
      <div className={a.actions}>
        <Badge tone={level === "ok" ? "ok" : level === "low" ? "warn" : "bad"}>{level === "ok" ? "Healthy" : level === "low" ? "Low" : level === "critical" ? "Critical" : "Out"}</Badge>
        {blocks.length > 0 && <span className={a.statSub}>Sold out: {blocks.join(", ")}</span>}
      </div>
      <div className={a.actions}>
        <div className={s.field} style={{ width: "8rem" }}>
          <label className={s.label} htmlFor={`q-${item.id}`}>
            Quantity ({item.unit})
          </label>
          <input id={`q-${item.id}`} className={s.input} inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} data-testid={`stock-qty-${item.id}`} />
        </div>
        <button
          type="button"
          className={cx(s.btn, s.small, s.ember)}
          onClick={() => {
            const n = parse();
            if (n !== null) {
              update((st) => receiveStock(st, item.id, n));
              track("feature", "menu-inventory");
              setQty("");
            }
          }}
          data-testid={`stock-receive-${item.id}`}
        >
          Receive delivery
        </button>
        <button
          type="button"
          className={cx(s.btn, s.small, s.ghost)}
          onClick={() => {
            const n = parse();
            if (n !== null) {
              update((st) => setStock(st, item.id, n));
              setQty("");
            }
          }}
          data-testid={`stock-set-${item.id}`}
        >
          Set count
        </button>
      </div>
      {msg && (
        <p className={a.msg} role="alert">
          {msg}
        </p>
      )}
    </li>
  );
}

export function Inventory() {
  const state = store.use();
  const blocked = (id: string) => state.menu.filter((d) => isSoldOut(state, d.id) && d.available && limitingIngredient(state, d.id) === state.ingredients.find((i) => i.id === id)?.name).map((d) => d.name);
  const attention = state.ingredients.filter((i) => stockLevel(i) !== "ok").length;
  return (
    <>
      <div className={a.head}>
        <div>
          <h1 className={a.h1}>
            Stock &amp; <em>pars</em>
          </h1>
          <p className={a.sub}>Orders use ingredients by recipe. When one runs out, every dish that needs it is 86&apos;d automatically.</p>
        </div>
        <button type="button" className={cx(s.btn, s.ember)} onClick={() => update((st) => topUpToPar(st))} data-testid="stock-topup">
          Top everything up to par
        </button>
      </div>
      <p className={cx(a.msg, attention ? a.warnMsg : a.good)} role="status">
        {attention ? `${attention} ingredient${attention === 1 ? "" : "s"} below par.` : "Everything is at or above par."}
      </p>
      <ul className={a.list}>
        {state.ingredients.map((i) => (
          <Row key={i.id} item={i} blocks={blocked(i.id)} />
        ))}
      </ul>
    </>
  );
}
