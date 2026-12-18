"use client";

import { useState } from "react";
import { DIET_REQUESTS, TAG_LABEL } from "../data";
import { addToCart, buildLine, remainingPortions, cartQty } from "../pricing";
import { useApp } from "../ctx";
import { commit, patchUi, store } from "../store";
import type { CartLine, Dish } from "../types";
import { Modal } from "../ui/Modal";
import { DishArt } from "../ui/DishArt";
import { aud, uid } from "../../../_shared/format";
import { Field } from "../ui/bits";
import s from "../ui/shared.module.css";
import m from "./menu.module.css";

interface Props {
  dish: Dish;
  editLine?: CartLine;
}

export function DishSheet({ dish, editLine }: Props) {
  const { track } = useApp();
  const state = store.use();
  const [choiceId, setChoiceId] = useState(() => dish.choices?.find((c) => c.label === editLine?.choice)?.id ?? dish.choices?.[0]?.id);
  const [extraIds, setExtraIds] = useState<string[]>(() => (dish.extras ?? []).filter((e) => editLine?.extras.includes(e.label)).map((e) => e.id));
  const [diet, setDiet] = useState<string[]>(editLine?.diet ?? []);
  const [note, setNote] = useState(editLine?.note ?? "");
  const [qty, setQty] = useState(editLine?.qty ?? 1);
  const [message, setMessage] = useState("");

  const left = remainingPortions(state, dish.id) - cartQty(state.cart, dish.id, editLine?.id);
  const maxQty = Math.max(1, Math.min(12, left));
  const preview = buildLine(dish, { choiceId, extraIds, diet, note, qty }, "preview");
  const close = () => patchUi({ dishId: null, editLineId: null });

  function submit() {
    const line = buildLine(dish, { choiceId, extraIds, diet, note: note.trim(), qty }, uid("ln"));
    const result = commit((st) => addToCart(st, line, editLine?.id), () => true);
    if (result.error && result.state === state) {
      setMessage(result.error);
      return;
    }
    track("feature", editLine ? "edit-cart-line" : "add-to-cart");
    patchUi({ dishId: null, editLineId: null, cartOpen: Boolean(editLine) });
  }

  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  return (
    <Modal
      title={dish.name}
      onClose={close}
      testId="dish-sheet"
      footer={
        <div className={m.sheetFoot}>
          <div className={m.qty} role="group" aria-label="Quantity">
            <button type="button" className={m.qtyBtn} onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Fewer" data-testid="sheet-qty-minus">
              &minus;
            </button>
            <span className={m.qtyNum} aria-live="polite" data-testid="sheet-qty">
              {qty}
            </span>
            <button type="button" className={m.qtyBtn} onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} aria-label="More" data-testid="sheet-qty-plus">
              +
            </button>
          </div>
          <button type="button" className={`${s.btn} ${s.ember}`} onClick={submit} data-testid="sheet-add">
            {editLine ? "Update" : "Add to cart"} &middot; {aud(preview.unit * qty)}
          </button>
        </div>
      }
    >
      <DishArt kind={dish.art} id={dish.id} className={m.sheetArt} priority />
      <p className={m.sheetDesc}>{dish.desc}</p>
      {dish.tags.length > 0 && <p className={s.hint}>{dish.tags.map((t) => TAG_LABEL[t]).join(", ")}</p>}
      {left <= 3 && <p className={m.notice}>Only {Math.max(left, 0)} more can be made tonight.</p>}

      {dish.choices && (
        <fieldset className={m.group}>
          <legend>
            {dish.choiceLabel ?? "Choose one"} <span className={m.req}>Required</span>
          </legend>
          {dish.choices.map((c) => (
            <label key={c.id} className={m.opt}>
              <input type="radio" name={`choice-${dish.id}`} checked={choiceId === c.id} onChange={() => setChoiceId(c.id)} data-testid={`choice-${c.id}`} />
              <span className={m.optLabel}>{c.label}</span>
              {c.price !== 0 && <span className={m.optPrice}>{c.price > 0 ? "+" : ""}{aud(c.price)}</span>}
            </label>
          ))}
        </fieldset>
      )}

      {dish.extras && dish.extras.length > 0 && (
        <fieldset className={m.group}>
          <legend>Extras</legend>
          {dish.extras.map((e) => (
            <label key={e.id} className={m.opt}>
              <input type="checkbox" checked={extraIds.includes(e.id)} onChange={() => setExtraIds((cur) => toggle(cur, e.id))} data-testid={`extra-${e.id}`} />
              <span className={m.optLabel}>{e.label}</span>
              <span className={m.optPrice}>+{aud(e.price)}</span>
            </label>
          ))}
        </fieldset>
      )}

      <fieldset className={m.group}>
        <legend>Dietary requests</legend>
        {DIET_REQUESTS.map((d) => (
          <label key={d} className={m.opt}>
            <input type="checkbox" checked={diet.includes(d)} onChange={() => setDiet((cur) => toggle(cur, d))} />
            <span className={m.optLabel}>{d}</span>
          </label>
        ))}
      </fieldset>

      <Field label="Special instructions" hint="The kitchen sees this on the docket.">
        {(p) => <textarea {...p} className={s.input} value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} data-testid="sheet-note" />}
      </Field>
      {message && (
        <p className={m.warnBox} role="alert">
          {message}
        </p>
      )}
    </Modal>
  );
}
