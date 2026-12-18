"use client";

import { useState } from "react";
import { addListing, daysOnMarket, setListingPrice, setListingStatus, toggleFeatured } from "../crm";
import { ListingImage } from "../art/ListingImage";
import { store } from "../store";
import type { AurelState, ContactErrors, Listing, ListingStatus, ListingType } from "../types";
import { Dialog } from "../ui/Dialog";
import { DemoNote, Spinner, TextField, SelectField, delay } from "../ui/Form";
import ui from "../ui/ui.module.css";
import css from "./admin.module.css";

interface Props {
  state: AurelState;
  now: number;
  onFeature: (id: string) => void;
}

function PriceCell({ listing, onSaved }: { listing: Listing; onSaved: () => void }) {
  const [value, setValue] = useState(String(listing.price));
  const [error, setError] = useState("");
  const n = Number(value);
  const dirty = n !== listing.price;
  return (
    <form
      className={css.priceForm}
      onSubmit={(e) => {
        e.preventDefault();
        if (!Number.isFinite(n) || n < 100_000) {
          setError("At least $100,000");
          return;
        }
        setError("");
        store.set((s) => setListingPrice(s, listing.id, n));
        onSaved();
      }}
    >
      <label>
        <span className={css.srOnly}>Price for {listing.address}</span>
        <input inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={error ? true : undefined} data-testid={`price-input-${listing.id}`} />
      </label>
      <button type="submit" className={css.btnSmall} disabled={!dirty} data-testid={`price-save-${listing.id}`}>
        Save
      </button>
      {error ? <span role="alert" className={css.err}>{error}</span> : null}
    </form>
  );
}

function AddDialog({ state, onClose, onAdded }: { state: AurelState; onClose: () => void; onAdded: (address: string) => void }) {
  const [address, setAddress] = useState("");
  const [suburb, setSuburb] = useState("");
  const [type, setType] = useState<ListingType>("house");
  const [beds, setBeds] = useState("3");
  const [baths, setBaths] = useState("2");
  const [cars, setCars] = useState("1");
  const [price, setPrice] = useState("");
  const [agentId, setAgentId] = useState(state.agents[0]?.id ?? "");
  const [status, setStatus] = useState<ListingStatus>("live");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<ContactErrors & Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    await delay(500);
    const r = addListing(store.get(), { address, suburb, type, beds: Number(beds), baths: Number(baths), cars: Number(cars), price: Number(price), method: "guide", agentId, status, description }, Date.now());
    setBusy(false);
    if (!r.ok) {
      setErrors(r.errors);
      return;
    }
    store.set(() => r.state);
    onAdded(r.listing.address);
  }

  return (
    <Dialog title="Add a listing" onClose={onClose} variant="wide" testId="add-listing-dialog">
      <form className={css.stack} onSubmit={submit} noValidate>
        <div className={ui.row}>
          <TextField label="Street address" value={address} onChange={setAddress} error={errors.address} testId="add-address" />
          <TextField label="Suburb" value={suburb} onChange={setSuburb} error={errors.suburb} testId="add-suburb" />
        </div>
        <div className={ui.row}>
          <SelectField label="Type" value={type} onChange={(v) => setType(v as ListingType)} options={["house", "apartment", "penthouse", "terrace", "waterfront"].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} testId="add-type" />
          <TextField label="Price ($)" type="number" inputMode="numeric" value={price} onChange={setPrice} error={errors.price} testId="add-price" />
        </div>
        <div className={ui.row}>
          <TextField label="Bedrooms" type="number" value={beds} onChange={setBeds} min={1} max={9} />
          <TextField label="Bathrooms" type="number" value={baths} onChange={setBaths} min={1} max={9} />
        </div>
        <div className={ui.row}>
          <TextField label="Car spaces" type="number" value={cars} onChange={setCars} min={0} max={9} />
          <SelectField label="Agent" value={agentId} onChange={setAgentId} options={state.agents.map((a) => ({ value: a.id, label: a.name }))} />
        </div>
        <SelectField label="Publish as" value={status} onChange={(v) => setStatus(v as ListingStatus)} options={[{ value: "live", label: "Live on the public site" }, { value: "draft", label: "Draft (hidden)" }]} testId="add-status" />
        <TextField label="Description (optional)" multiline value={description} onChange={setDescription} />
        <DemoNote>Demo only: nothing is sent. A live listing appears on the public site immediately.</DemoNote>
        <button type="submit" className={ui.btn} disabled={busy} data-testid="add-listing-submit">
          {busy ? <><Spinner /> Saving...</> : "Add listing"}
        </button>
      </form>
    </Dialog>
  );
}

export function Properties({ state, now, onFeature }: Props) {
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState("");
  return (
    <section className={css.pane} aria-labelledby="prop-title">
      <div className={css.toolbar}>
        <h2 id="prop-title" className={css.paneTitle}>
          Properties
        </h2>
        <button type="button" className={css.btn} onClick={() => setAdding(true)} data-testid="add-listing">
          Add listing
        </button>
      </div>
      <p className={css.srOnly} role="status" aria-live="polite">{toast}</p>
      {toast ? <p className={css.toast}>{toast}</p> : null}
      <div className={css.tableWrap}>
        <table className={css.table}>
          <caption className={css.srOnly}>Listings</caption>
          <thead>
            <tr>
              <th scope="col">Property</th>
              <th scope="col">Status</th>
              <th scope="col">Price</th>
              <th scope="col">Featured</th>
              <th scope="col">Days</th>
              <th scope="col">Views</th>
              <th scope="col">Enquiries</th>
            </tr>
          </thead>
          <tbody>
            {state.listings.map((l) => (
              <tr key={l.id} data-testid={`property-row-${l.id}`}>
                <th scope="row">
                  <div className={css.propCell}>
                    <ListingImage listingId={l.id} art={l.art} shot="exterior" className={css.propThumb} />
                    <div>
                      {l.address}
                      <span className={css.muted} style={{ display: "block" }}>{l.suburb}</span>
                    </div>
                  </div>
                </th>
                <td>
                  <label>
                    <span className={css.srOnly}>Status for {l.address}</span>
                    <select value={l.status} onChange={(e) => { store.set((s) => setListingStatus(s, l.id, e.target.value as ListingStatus)); onFeature("listing-status"); }} data-testid={`status-${l.id}`}>
                      <option value="draft">Draft</option>
                      <option value="live">Live</option>
                      <option value="under-offer">Under offer</option>
                      <option value="sold">Sold</option>
                    </select>
                  </label>
                </td>
                <td>
                  <PriceCell key={`${l.id}-${l.price}`} listing={l} onSaved={() => { onFeature("price-edit"); setToast(`Price updated for ${l.address}.`); }} />
                </td>
                <td>
                  <label className={css.check}>
                    <input type="checkbox" checked={l.featured} onChange={() => store.set((s) => toggleFeatured(s, l.id))} data-testid={`featured-${l.id}`} />
                    <span className={css.srOnly}>Featured on the home page: {l.address}</span>
                  </label>
                </td>
                <td>{daysOnMarket(l, now)}</td>
                <td>{l.views}</td>
                <td>{l.enquiries}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {adding ? (
        <AddDialog
          state={state}
          onClose={() => setAdding(false)}
          onAdded={(address) => {
            setAdding(false);
            setToast(`${address} added. Live listings appear on the public site now.`);
            onFeature("add-listing");
          }}
        />
      ) : null}
    </section>
  );
}
