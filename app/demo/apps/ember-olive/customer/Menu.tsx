"use client";

import { useMemo, useState } from "react";
import { CATEGORIES, TAG_LABEL } from "../data";
import { remainingPortions, soldOutReason } from "../logic";
import { patchUi, store } from "../store";
import type { Category, Dish, Tag } from "../types";
import { DishArt } from "../ui/DishArt";
import { aud, cx } from "../../../_shared/format";
import s from "../ui/shared.module.css";
import m from "./menu.module.css";

const FILTERS: { id: Tag | "NN"; label: string }[] = [
  { id: "V", label: "Vegetarian" },
  { id: "VG", label: "Vegan" },
  { id: "GF", label: "Gluten free" },
  { id: "DF", label: "Dairy free" },
  { id: "NN", label: "No nuts" },
];

export function DishCard({ dish }: { dish: Dish }) {
  const state = store.use();
  const reason = soldOutReason(state, dish.id);
  const left = remainingPortions(state, dish.id);
  const needsChoice = Boolean(dish.choices?.length || dish.extras?.length);
  return (
    <li className={m.card} data-testid={`dish-${dish.id}`}>
      <DishArt kind={dish.art} id={dish.id} className={cx(m.art, reason && m.soldArt)} />
      <div className={m.cardBody}>
        <div className={m.cardTop}>
          <h3 className={m.name}>{dish.name}</h3>
          <span className={m.price}>{aud(dish.price)}</span>
        </div>
        <p className={m.desc}>{dish.desc}</p>
        {dish.tags.length > 0 && (
          <ul className={m.tags} aria-label="Dietary information" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {dish.tags.map((t) => (
              <li key={t} className={m.tag} title={TAG_LABEL[t]}>
                <span aria-hidden="true">{t}</span>
                <span className={s.sr}>{TAG_LABEL[t]}</span>
              </li>
            ))}
          </ul>
        )}
        <div className={m.cardFoot}>
          {reason ? (
            <span className={m.sold} data-testid={`soldout-${dish.id}`}>
              {reason}
            </span>
          ) : left <= 3 ? (
            <span className={m.low}>Only {left} left</span>
          ) : (
            <span />
          )}
          <button
            type="button"
            className={cx(s.btn, s.small)}
            disabled={Boolean(reason)}
            onClick={() => patchUi({ dishId: dish.id, editLineId: null })}
            data-testid={`menu-add-${dish.id}`}
            aria-label={reason ? `${dish.name}, ${reason}` : `${needsChoice ? "Customise and add" : "Add"} ${dish.name}`}
          >
            {reason ? "Unavailable" : needsChoice ? "Customise" : "Add"}
          </button>
        </div>
      </div>
    </li>
  );
}

export function Menu() {
  const state = store.use();
  const [cat, setCat] = useState<Category | "all">("share");
  const [query, setQuery] = useState("");
  const [diet, setDiet] = useState<(Tag | "NN")[]>([]);

  const dishes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.menu.filter((d) => {
      if (!q && cat !== "all" && d.cat !== cat) return false;
      if (q && !`${d.name} ${d.desc}`.toLowerCase().includes(q)) return false;
      for (const f of diet) {
        if (f === "NN" ? d.tags.includes("N") : !d.tags.includes(f)) return false;
      }
      return true;
    });
  }, [state.menu, cat, query, diet]);

  const toggle = (id: Tag | "NN") => setDiet((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const filtered = query.trim() !== "" || diet.length > 0;

  return (
    <section aria-labelledby="menu-h">
      <div className={m.tools}>
        <div className={cx(s.sectionHead)} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", alignItems: "end" }}>
          <h1 id="menu-h" style={{ margin: 0, font: '400 clamp(2.2rem,5vw,3.6rem)/1 "Demo Instrument Serif", Georgia, serif' }}>
            The <em style={{ color: "var(--ember)" }}>menu</em>
          </h1>
          <div className={cx(s.field, m.search)} style={{ flex: "1 1 18rem", maxWidth: "28rem" }}>
            <label className={s.label} htmlFor="menu-search">
              Search dishes
            </label>
            <input
              id="menu-search"
              type="search"
              className={s.input}
              value={query}
              placeholder="Try lamb, burrata or pavlova"
              onChange={(e) => setQuery(e.target.value)}
              data-testid="menu-search"
            />
          </div>
        </div>
        <div className={m.tabs} role="group" aria-label="Menu categories">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className={cx(m.tabBtn, cat === c.id && !query.trim() && m.tabOn)}
              aria-pressed={cat === c.id && !query.trim()}
              onClick={() => {
                setCat(c.id);
                setQuery("");
              }}
              data-testid={`menu-tab-${c.id}`}
            >
              {c.label}
            </button>
          ))}
          <button
            type="button"
            className={cx(m.tabBtn, cat === "all" && !query.trim() && m.tabOn)}
            aria-pressed={cat === "all" && !query.trim()}
            onClick={() => {
              setCat("all");
              setQuery("");
            }}
            data-testid="menu-tab-all"
          >
            Everything
          </button>
        </div>
        <div className={m.diet} role="group" aria-label="Dietary filters">
          <span className={m.dietLabel}>Dietary</span>
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className={cx(s.chip, diet.includes(f.id) && s.chipOn)} aria-pressed={diet.includes(f.id)} onClick={() => toggle(f.id)} data-testid={`menu-filter-${f.id}`}>
              {f.label}
            </button>
          ))}
        </div>
        <p className={s.hint} role="status" aria-live="polite">
          {dishes.length} {dishes.length === 1 ? "dish" : "dishes"} shown. Prices include GST.
        </p>
      </div>

      {dishes.length === 0 ? (
        <div className={m.empty} data-testid="menu-empty">
          <h3>Nothing matches that</h3>
          <p>No dishes fit your search and dietary filters. Try fewer filters or a different word.</p>
          <button
            type="button"
            className={s.btn}
            onClick={() => {
              setQuery("");
              setDiet([]);
              setCat("all");
            }}
          >
            Clear search and filters
          </button>
        </div>
      ) : (
        <ul className={m.grid} style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {dishes.map((d) => (
            <DishCard key={d.id} dish={d} />
          ))}
        </ul>
      )}
      {filtered && dishes.length > 0 ? <p className={s.hint}>Showing results across the whole menu.</p> : null}
    </section>
  );
}
