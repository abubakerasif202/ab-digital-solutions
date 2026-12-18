"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { aud } from "../../../_shared/format";
import { ProductArt } from "../art/ProductArt";
import { useApp } from "../ctx";
import { CATEGORIES, CATEGORY_LABEL, FORM_LABEL, PALETTE, createProduct, deleteProduct, productStock, saveProduct } from "../logic";
import { patch, run } from "../store";
import type { ArtForm, Category, Product, VantaState } from "../types";
import { Drawer } from "../ui/Drawer";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";

interface Form { name: string; tagline: string; price: string; compareAt: string; reorder: string; status: Product["status"]; featured: boolean; colours: string[] }
const toForm = (p: Product): Form => ({ name: p.name, tagline: p.tagline, price: String(p.basePrice), compareAt: p.compareAt === null ? "" : String(p.compareAt), reorder: String(p.reorderPoint), status: p.status, featured: p.featured, colours: p.colourways.map((c) => c.id) });
const FORMS = Object.keys(FORM_LABEL) as ArtForm[];

export function Products({ state }: { state: VantaState }) {
  const { track, notify } = useApp();
  const [q, setQ] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [adding, setAdding] = useState(false);
  const [add, setAdd] = useState({ name: "", category: "desk" as Category, form: "charger" as ArtForm, price: "99", units: "20", colours: ["graphite"] as string[] });
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const rows = state.products.filter((p) => !q.trim() || `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(q.trim().toLowerCase()));
  const product = editId ? state.products.find((p) => p.id === editId) : undefined;

  const openEdit = (p: Product) => { setEditId(p.id); setForm(toForm(p)); setError(""); setConfirmDelete(false); };
  const close = () => { setEditId(null); setForm(null); setAdding(false); setError(""); };
  const toggleColour = (list: string[], id: string) => (list.includes(id) ? list.filter((c) => c !== id) : [...list, id]);

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!product || !form) return;
    if (!form.colours.length) { setError("Keep at least one colourway."); return; }
    const next: Product = {
      ...product, name: form.name.trim(), tagline: form.tagline.trim(), basePrice: Number(form.price), compareAt: form.compareAt.trim() === "" ? null : Number(form.compareAt),
      reorderPoint: Number(form.reorder), status: form.status, featured: form.featured,
      colourways: PALETTE.filter((c) => form.colours.includes(c.id) || (product.colourways.some((x) => x.id === c.id) && form.colours.includes(c.id))),
    };
    const r = run((s) => saveProduct(s, next));
    if (!r.ok) { setError(r.message); return; }
    track("feature", "admin-edit-product");
    notify(`${next.name} saved. The storefront has updated.`);
    close();
  };

  const create = (e: FormEvent) => {
    e.preventDefault();
    const r = run((s, now) => createProduct(s, { name: add.name, category: add.category, form: add.form, price: Number(add.price), units: Number(add.units) || 0, colours: add.colours }, now));
    if (!r.ok) { setError(r.message); return; }
    track("feature", "admin-add-product");
    notify(`${add.name.trim()} added. It is live on the storefront.`);
    setAdd({ ...add, name: "" });
    close();
  };

  return (
    <div className={styles.shell}>
      <div className={styles.pageHead}><div><p className={ui.eyebrow}>Catalogue</p><h1>Products</h1></div>
        <div className={styles.stateGroup}>
          <label className={ui.field}><span className={ui.srOnly}>Search products</span><input className={ui.input} type="search" placeholder="Search name or SKU" value={q} onChange={(e) => setQ(e.target.value)} data-testid="product-search" /></label>
          <button type="button" className={`${ui.btn} ${ui.primary}`} onClick={() => { setAdding(true); setError(""); }} data-testid="add-product">Add product</button>
        </div>
      </div>
      <div className={styles.panel} style={{ padding: 0 }}>
        {rows.length ? (
          <div className={ui.tableWrap}>
            <table className={`${ui.table} ${ui.stack}`}>
              <caption className={ui.srOnly}>Products</caption>
              <thead><tr><th scope="col">Product</th><th scope="col">Category</th><th scope="col" className={ui.num}>Price</th><th scope="col" className={ui.num}>In stock</th><th scope="col">Status</th><th scope="col"><span className={ui.srOnly}>Edit</span></th></tr></thead>
              <tbody>{rows.map((p) => (
                <tr key={p.id} data-testid={`product-row-${p.id}`}>
                  <td data-label="Product"><div className={styles.cellMain}><span className={styles.mini}><ProductArt productId={p.id} colourId={p.colourways[0].id} form={p.form} c1={p.colourways[0].hex} c2={p.colourways[0].hex2} /></span><span><b>{p.name}</b>{p.featured ? <span className={ui.badge} style={{ marginLeft: 6 }}>Featured</span> : null}<br /><span className={ui.hint}>{p.sku}</span></span></div></td>
                  <td data-label="Category">{CATEGORY_LABEL[p.category]}</td>
                  <td data-label="Price" className={ui.num}>{aud(p.basePrice)}</td>
                  <td data-label="In stock" className={ui.num}>{productStock(p)}</td>
                  <td data-label="Status"><span className={`${ui.badge} ${p.status === "active" ? ui.badgeGood : ""}`}>{p.status === "active" ? "Live" : "Draft"}</span></td>
                  <td data-label="Edit"><button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`} data-testid={`edit-${p.id}`}>Edit</button></td>
                </tr>))}</tbody>
            </table>
          </div>
        ) : <p className={styles.empty}>No products match “{q}”.</p>}
      </div>

      <Drawer open={Boolean(product && form)} onClose={close} title={product ? `Edit ${product.name}` : "Edit product"} testId="product-drawer">
        {product && form ? (
          <form className={styles.formGrid} onSubmit={save} noValidate>
            <label className={ui.field}><span className={ui.label}>Name</span><input className={ui.input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-autofocus data-testid="edit-name" /></label>
            <label className={ui.field}><span className={ui.label}>Tagline</span><input className={ui.input} value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} /></label>
            <div className={ui.grid2}>
              <label className={ui.field}><span className={ui.label}>Price (AUD, GST incl.)</span><input className={ui.input} type="number" min={1} step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} data-testid="edit-price" /></label>
              <label className={ui.field}><span className={ui.label}>Was price (optional)</span><input className={ui.input} type="number" min={0} step="0.01" value={form.compareAt} onChange={(e) => setForm({ ...form, compareAt: e.target.value })} data-testid="edit-compare" /></label>
            </div>
            <label className={ui.field}><span className={ui.label}>Reorder point (units)</span><input className={ui.input} type="number" min={0} value={form.reorder} onChange={(e) => setForm({ ...form, reorder: e.target.value })} data-testid="edit-reorder" /></label>
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend className={ui.label} style={{ marginBottom: 8 }}>Colourways</legend>
              <div className={styles.stateGroup}>{PALETTE.map((c) => <button key={c.id} type="button" className={ui.chip} aria-pressed={form.colours.includes(c.id)} onClick={() => setForm({ ...form, colours: toggleColour(form.colours, c.id) })}><i style={{ width: 12, height: 12, borderRadius: "50%", background: c.hex, border: "1px solid rgba(255,255,255,.4)", display: "inline-block" }} />{c.name}</button>)}</div></fieldset>
            <label className={styles.stateGroup} style={{ minHeight: 44 }}><input type="checkbox" checked={form.status === "active"} onChange={(e) => setForm({ ...form, status: e.target.checked ? "active" : "draft" })} style={{ width: 20, height: 20 }} data-testid="edit-live" /> Published on the storefront</label>
            <label className={styles.stateGroup} style={{ minHeight: 44 }}><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} style={{ width: 20, height: 20 }} /> Featured on the homepage</label>
            {error ? <p className={ui.error} role="alert" data-testid="product-error">{error}</p> : null}
            <button type="submit" className={`${ui.btn} ${ui.primary}`} data-testid="save-product">Save changes</button>
            {confirmDelete ? (
              <div className={styles.banner} role="alertdialog" aria-label="Confirm delete"><span>Delete {product.name}? Past orders keep their history.</span>
                <button type="button" className={`${ui.btn} ${ui.danger} ${ui.small}`} onClick={() => { patch((s) => deleteProduct(s, product.id)); notify(`${product.name} deleted.`); close(); }} data-testid="confirm-delete">Yes, delete</button>
                <button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => setConfirmDelete(false)}>Keep it</button></div>
            ) : <button type="button" className={`${ui.btn} ${ui.danger}`} onClick={() => setConfirmDelete(true)} data-testid="delete-product">Delete product…</button>}
          </form>
        ) : null}
      </Drawer>

      <Drawer open={adding} onClose={close} title="Add product" testId="add-drawer">
        <form className={styles.formGrid} onSubmit={create} noValidate>
          <label className={ui.field}><span className={ui.label}>Name</span><input className={ui.input} value={add.name} onChange={(e) => { setAdd({ ...add, name: e.target.value }); setError(""); }} data-autofocus data-testid="new-name" /></label>
          <div className={ui.grid2}>
            <label className={ui.field}><span className={ui.label}>Category</span><select className={ui.select} value={add.category} onChange={(e) => setAdd({ ...add, category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</select></label>
            <label className={ui.field}><span className={ui.label}>Form</span><select className={ui.select} value={add.form} onChange={(e) => setAdd({ ...add, form: e.target.value as ArtForm })}>{FORMS.map((f) => <option key={f} value={f}>{FORM_LABEL[f]}</option>)}</select></label>
          </div>
          <div className={ui.grid2}>
            <label className={ui.field}><span className={ui.label}>Price (AUD)</span><input className={ui.input} type="number" min={1} step="0.01" value={add.price} onChange={(e) => setAdd({ ...add, price: e.target.value })} data-testid="new-price" /></label>
            <label className={ui.field}><span className={ui.label}>Opening stock (units)</span><input className={ui.input} type="number" min={0} value={add.units} onChange={(e) => setAdd({ ...add, units: e.target.value })} data-testid="new-units" /></label>
          </div>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend className={ui.label} style={{ marginBottom: 8 }}>Colourways</legend>
            <div className={styles.stateGroup}>{PALETTE.map((c) => <button key={c.id} type="button" className={ui.chip} aria-pressed={add.colours.includes(c.id)} onClick={() => setAdd({ ...add, colours: toggleColour(add.colours, c.id) })}>{c.name}</button>)}</div></fieldset>
          {error ? <p className={ui.error} role="alert">{error}</p> : null}
          <button type="submit" className={`${ui.btn} ${ui.primary}`} data-testid="create-product">Create product</button>
        </form>
      </Drawer>
    </div>
  );
}
