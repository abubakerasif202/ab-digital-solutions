"use client";

import { useState } from "react";
import { CATEGORIES, TAG_LABEL } from "../data";
import { addDish, deleteDish, toggleDish, updateDish, validateDish } from "../ops";
import type { DishInput } from "../ops";
import { soldOutReason } from "../pricing";
import type { Errors } from "../pricing";
import { store, update } from "../store";
import { useApp } from "../ctx";
import type { Category, Dish, Tag } from "../types";
import { Modal } from "../ui/Modal";
import { DishArt } from "../ui/DishArt";
import { Badge, Field } from "../ui/bits";
import { aud, cx } from "../../../_shared/format";
import a from "./admin.module.css";
import s from "../ui/shared.module.css";

const TAGS: Tag[] = ["V", "VG", "GF", "DF", "N"];

function DishForm({ dish, onClose }: { dish: Dish | null; onClose: () => void }) {
  const { track } = useApp();
  const [name, setName] = useState(dish?.name ?? "");
  const [price, setPrice] = useState(dish ? String(dish.price) : "");
  const [desc, setDesc] = useState(dish?.desc ?? "");
  const [cat, setCat] = useState<Category>(dish?.cat ?? "share");
  const [tags, setTags] = useState<Tag[]>(dish?.tags ?? []);
  const [errors, setErrors] = useState<Errors>({});

  function save(event: React.FormEvent) {
    event.preventDefault();
    const input: DishInput = { name, price: Number(price), desc, cat, tags };
    const found = validateDish(input);
    setErrors(found);
    if (Object.keys(found).length) return;
    update((st) => (dish ? updateDish(st, dish.id, input) : addDish(st, input)));
    track("feature", "menu-inventory");
    onClose();
  }

  return (
    <Modal title={dish ? `Edit ${dish.name}` : "Add a dish"} onClose={onClose} testId="dish-form">
      <form onSubmit={save} noValidate style={{ display: "grid", gap: "1rem" }}>
        <Field label="Name" error={errors.name}>
          {(p) => <input {...p} className={s.input} value={name} onChange={(e) => setName(e.target.value)} data-autofocus data-testid="dish-name" />}
        </Field>
        <div className={s.grid2}>
          <Field label="Price (AUD, GST included)" error={errors.price}>
            {(p) => <input {...p} className={s.input} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} data-testid="dish-price" />}
          </Field>
          <Field label="Category">
            {(p) => (
              <select {...p} className={s.input} value={cat} onChange={(e) => setCat(e.target.value as Category)}>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <Field label="Description" error={errors.desc}>
          {(p) => <textarea {...p} className={s.input} value={desc} onChange={(e) => setDesc(e.target.value)} data-testid="dish-desc" />}
        </Field>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className={s.label}>Dietary tags</legend>
          <div className={a.filters}>
            {TAGS.map((t) => (
              <button key={t} type="button" className={cx(s.chip, tags.includes(t) && s.chipOn)} aria-pressed={tags.includes(t)} onClick={() => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]))}>
                {t} &middot; {TAG_LABEL[t]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className={a.actions} style={{ justifyContent: "flex-end" }}>
          <button type="button" className={cx(s.btn, s.ghost)} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={cx(s.btn, s.ember)} data-testid="dish-save">
            {dish ? "Save changes" : "Add dish"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function MenuEditor() {
  const state = store.use();
  const [editing, setEditing] = useState<Dish | "new" | null>(null);
  const [deleting, setDeleting] = useState<Dish | null>(null);
  const [cat, setCat] = useState<Category | "all">("all");
  const rows = state.menu.filter((d) => cat === "all" || d.cat === cat);

  return (
    <>
      <div className={a.head}>
        <div>
          <h1 className={a.h1}>
            Menu <em>editor</em>
          </h1>
          <p className={a.sub}>Changes show on the customer menu straight away. 86 a dish to take it off the board.</p>
        </div>
        <button type="button" className={cx(s.btn, s.ember)} onClick={() => setEditing("new")} data-testid="menu-new">
          Add a dish
        </button>
      </div>
      <div className={a.filters} role="group" aria-label="Filter by category">
        <button type="button" className={cx(s.chip, cat === "all" && s.chipOn)} aria-pressed={cat === "all"} onClick={() => setCat("all")}>
          All
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" className={cx(s.chip, cat === c.id && s.chipOn)} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <div className={a.empty}>No dishes in this category.</div>
      ) : (
        <div className={a.panel}>
          <div className={a.scroll}>
            <table className={a.table}>
              <caption className={s.sr}>Menu items</caption>
              <thead>
                <tr>
                  <th scope="col">Dish</th>
                  <th scope="col">Price</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => {
                  const reason = soldOutReason(state, d.id);
                  return (
                    <tr key={d.id} data-testid={`menu-row-${d.id}`}>
                      <td>
                        <div className={a.dishCell}>
                          <DishArt kind={d.art} id={d.id} className={a.dishThumb} />
                          <div>
                            {d.name}
                            <span className={a.statSub} style={{ display: "block" }}>
                              {CATEGORIES.find((c) => c.id === d.cat)?.label}
                              {d.tags.length ? ` · ${d.tags.join(" ")}` : ""}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className={a.mono}>{aud(d.price)}</td>
                      <td>
                        <Badge tone={reason ? "bad" : "ok"}>{reason ?? "On the menu"}</Badge>
                      </td>
                      <td>
                        <span className={a.actions}>
                          <button type="button" className={cx(s.btn, s.small, s.ghost)} onClick={() => update((st) => toggleDish(st, d.id))} aria-pressed={!d.available} data-testid={`menu-86-${d.id}`}>
                            {d.available ? "86 it" : "Bring back"}
                          </button>
                          <button type="button" className={cx(s.btn, s.small, s.ghost)} onClick={() => setEditing(d)} data-testid={`menu-edit-${d.id}`}>
                            Edit
                          </button>
                          <button type="button" className={cx(s.btn, s.small, s.danger)} onClick={() => setDeleting(d)} data-testid={`menu-delete-${d.id}`}>
                            Delete
                          </button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {editing && <DishForm key={editing === "new" ? "new" : editing.id} dish={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <Modal
          title="Delete this dish?"
          onClose={() => setDeleting(null)}
          testId="delete-confirm"
          footer={
            <>
              <button type="button" className={cx(s.btn, s.ghost)} onClick={() => setDeleting(null)} data-autofocus>
                Keep it
              </button>
              <button
                type="button"
                className={cx(s.btn, s.ember)}
                onClick={() => {
                  update((st) => deleteDish(st, deleting.id));
                  setDeleting(null);
                }}
                data-testid="delete-confirm-yes"
              >
                Delete {deleting.name}
              </button>
            </>
          }
        >
          <p style={{ margin: 0 }}>{deleting.name} will disappear from the customer menu and from any carts. Past orders keep their record.</p>
        </Modal>
      )}
    </>
  );
}
