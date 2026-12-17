"use client";

import { useState } from "react";
import { recordView, toggleFavourite } from "../crm";
import { DEFAULT_FILTERS, isPublic, type Filters } from "../search";
import { store } from "../store";
import type { AurelState } from "../types";
import type { AppCtx, Route } from "../nav";
import { Agents } from "./Agents";
import { BookDialog } from "./BookDialog";
import { Buy } from "./Buy";
import { EnquiryDialog } from "./EnquiryDialog";
import { Hero } from "./Hero";
import { ListingCard } from "./ListingCard";
import { Property } from "./Property";
import { Saved } from "./Saved";
import { Sell } from "./Sell";
import css from "./customer.module.css";

type Dialog =
  | { type: "book"; id: string; now: number }
  | { type: "enquire"; id: string }
  | { type: "ask"; agentId: string; id: string | null; text: string; title: string; source: string }
  | null;

interface Props {
  state: AurelState;
  route: Route;
  stamp: number;
  navigate: (route: Route) => void;
  filters: Filters;
  setFilters: (f: Filters) => void;
  ctx: AppCtx & { feature: (id: string) => void };
  onSeeCalendar: (eventId: string, start: number) => void;
  curtain: number;
}

const NAV: { id: Route["name"]; label: string }[] = [
  { id: "buy", label: "Buy" },
  { id: "sell", label: "Sell" },
  { id: "agents", label: "Agents" },
  { id: "saved", label: "Saved" },
];

export function Customer({ state, route, stamp, navigate, filters, setFilters, ctx, onSeeCalendar, curtain }: Props) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const pub = state.listings.filter(isPublic);
  const featured = pub.filter((l) => l.featured);
  const agentOf = (id: string) => state.agents.find((a) => a.id === id);
  const favourite = (id: string) => {
    ctx.feature("favourite");
    store.set((s) => toggleFavourite(s, id));
  };
  const view = (id: string) => store.set((s) => recordView(s, id));
  const open = (id: string) => navigate({ name: "property", id });
  const listing = route.name === "property" ? state.listings.find((l) => l.id === route.id) : undefined;

  let page;
  if (route.name === "home") {
    page = (
      <>
        <Hero slides={featured.slice(0, 4)} all={pub} filters={filters} onSearch={(f) => { setFilters(f); ctx.feature("search-filter"); navigate({ name: "buy" }); }} />
        <section className={css.band} aria-labelledby="feat-title">
          <div className={css.sectionHead}>
            <div>
              <p className={css.eyebrowDark}>Currently offered</p>
              <h2 id="feat-title">
                Featured <em>residences</em>
              </h2>
            </div>
            <button type="button" className={css.primary} onClick={() => navigate({ name: "buy" })} data-testid="view-all">
              View all {pub.length} properties
            </button>
          </div>
          <div className={css.featuredStrip}>
            {featured.slice(0, 3).map((l) => (
              <ListingCard key={l.id} listing={l} agent={agentOf(l.agentId)} layout="grid" favourite={state.favourites.includes(l.id)} onOpen={() => open(l.id)} onFavourite={() => favourite(l.id)} />
            ))}
          </div>
        </section>
      </>
    );
  } else if (route.name === "buy") {
    page = <Buy state={state} filters={filters} setFilters={setFilters} onOpen={open} onFavourite={favourite} onFeature={ctx.feature} />;
  } else if (route.name === "sell") {
    page = <Sell agents={state.agents} onRequest={(agentId, text) => setDialog({ type: "ask", agentId, id: null, text, title: "Request an appraisal", source: "Appraisal request" })} />;
  } else if (route.name === "agents") {
    page = <Agents agents={state.agents} onAsk={(agentId) => setDialog({ type: "ask", agentId, id: null, text: "", title: "Ask a question", source: "Ask the agent" })} />;
  } else if (route.name === "saved") {
    page = <Saved state={state} onOpen={open} onFavourite={favourite} onBrowse={() => navigate({ name: "buy" })} onFeature={ctx.feature} />;
  } else if (listing) {
    page = (
      <Property
        listing={listing}
        state={state}
        now={stamp}
        onBack={() => navigate({ name: "buy" })}
        onOpen={open}
        onFavourite={favourite}
        onBook={() => setDialog({ type: "book", id: listing.id, now: Date.now() })}
        onEnquire={() => setDialog({ type: "enquire", id: listing.id })}
        onAsk={() => setDialog({ type: "ask", agentId: listing.agentId, id: listing.id, text: "", title: `Ask ${agentOf(listing.agentId)?.name.split(" ")[0] ?? "the agent"}`, source: "Ask the agent" })}
        onFeature={ctx.feature}
        onView={view}
      />
    );
  } else {
    page = (
      <section className={css.section}>
        <div className={css.empty}>
          <h1>That property is no longer available</h1>
          <button type="button" className={css.primary} onClick={() => navigate({ name: "buy" })}>
            Back to properties
          </button>
        </div>
      </section>
    );
  }

  const bookListing = dialog?.type === "book" ? state.listings.find((l) => l.id === dialog.id) : undefined;
  const enqListing = dialog?.type === "enquire" ? state.listings.find((l) => l.id === dialog.id) : undefined;
  const askListing = dialog?.type === "ask" && dialog.id ? state.listings.find((l) => l.id === dialog.id) : undefined;
  const askAgent = dialog?.type === "ask" ? agentOf(dialog.agentId) : undefined;
  const enqAgent = enqListing ? agentOf(enqListing.agentId) : undefined;

  return (
    <div className={css.root} data-testid="aurel-customer">
      <header className={css.header}>
        <button type="button" className={css.brand} onClick={() => { setFilters(DEFAULT_FILTERS); navigate({ name: "home" }); }} aria-label="AUREL Property Group, home">
          AUREL
        </button>
        <nav className={css.nav} aria-label="Main">
          {NAV.map((n) => (
            <button key={n.id} type="button" className={css.navBtn} aria-current={route.name === n.id ? "page" : undefined} onClick={() => navigate({ name: n.id } as Route)} data-testid={`nav-${n.id}`}>
              {n.label}
              {n.id === "saved" && state.favourites.length > 0 ? <span className={css.navCount} data-testid="saved-badge">{state.favourites.length}</span> : null}
            </button>
          ))}
        </nav>
        <button type="button" className={css.crmLink} onClick={() => ctx.onViewChange("admin")} data-testid="open-crm">
          Open the agent CRM
        </button>
      </header>
      {curtain > 0 ? <div key={curtain} className={css.curtain} aria-hidden="true" /> : null}
      <main className={css.main} id="aurel-main">
        {page}
      </main>
      <footer className={css.footer}>
        <span>AUREL Property Group &middot; Level 4, 88 Elizabeth Bay Road, Elizabeth Bay NSW 2011 &middot; 02 5550 0100</span>
        <span>Fictional agency. Demo only: nothing is sent.</span>
      </footer>

      {dialog?.type === "book" && bookListing ? (
        <BookDialog
          listing={bookListing}
          state={state}
          now={dialog.now}
          onClose={() => setDialog(null)}
          onFeature={ctx.feature}
          onComplete={() => ctx.track("complete", "inspection-booked")}
          onSeeCalendar={(eventId, start) => { setDialog(null); onSeeCalendar(eventId, start); }}
        />
      ) : null}
      {dialog?.type === "enquire" && enqListing && enqAgent ? (
        <EnquiryDialog listing={enqListing} agent={enqAgent} source="Website enquiry" title="Enquire about this property" initialMessage={`Hello, I would like to know more about ${enqListing.address}.`} onClose={() => setDialog(null)} onFeature={ctx.feature} onComplete={() => ctx.track("complete", "enquiry-sent")} />
      ) : null}
      {dialog?.type === "ask" && askAgent ? (
        <EnquiryDialog listing={askListing ?? null} agent={askAgent} source={dialog.source} title={dialog.title} initialMessage={dialog.text} onClose={() => setDialog(null)} onFeature={ctx.feature} onComplete={() => ctx.track("complete", "enquiry-sent")} />
      ) : null}
    </div>
  );
}
