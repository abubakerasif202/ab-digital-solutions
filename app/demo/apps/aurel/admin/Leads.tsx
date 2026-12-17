"use client";

import { useState } from "react";
import { audWhole } from "../../../_shared/format";
import { useMediaQuery } from "../../../_shared/hooks";
import { relative } from "../dates";
import { stageLabel } from "../crm";
import type { AurelState, Lead } from "../types";
import css from "./admin.module.css";
import { LeadDrawer } from "./LeadDrawer";

interface Props {
  state: AurelState;
  now: number;
  openId: string | null;
  onOpen: (id: string | null) => void;
  onFeature: (id: string) => void;
}

type SortKey = "newest" | "name" | "budget";

export function Leads({ state, now, openId, onOpen, onFeature }: Props) {
  const narrow = useMediaQuery("(max-width: 760px)");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [source, setSource] = useState("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const sources = [...new Set(state.leads.map((l) => l.source))].sort();
  const q = query.trim().toLowerCase();
  const rows = state.leads
    .filter((l) => (status === "all" || l.status === status) && (source === "all" || l.source === source) && (!q || `${l.name} ${l.email} ${l.interest}`.toLowerCase().includes(q)))
    .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "budget" ? b.budget - a.budget : b.createdAt - a.createdAt));
  const open = state.leads.find((l) => l.id === openId);
  const dealOf = (l: Lead) => state.deals.find((d) => d.leadId === l.id && !d.lost);
  const agentOf = (l: Lead) => state.agents.find((a) => a.id === l.agentId);
  const pick = (id: string) => {
    onFeature("lead-detail");
    onOpen(id);
  };

  return (
    <section className={css.pane} aria-labelledby="leads-title">
      <div className={css.toolbar}>
        <h2 id="leads-title" className={css.paneTitle}>
          Leads
        </h2>
        <p className={css.stats} role="status" aria-live="polite" data-testid="leads-count">
          {rows.length} of {state.leads.length}
        </p>
      </div>
      <div className={css.filters}>
        <label className={css.inline}>
          <span>Search</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email or interest" data-testid="leads-search" />
        </label>
        <label className={css.inline}>
          <span>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} data-testid="leads-status">
            <option value="all">All</option>
            <option value="new">New</option>
            <option value="active">Active</option>
            <option value="won">Won</option>
            <option value="lost">Lost</option>
          </select>
        </label>
        <label className={css.inline}>
          <span>Source</span>
          <select value={source} onChange={(e) => setSource(e.target.value)} data-testid="leads-source">
            <option value="all">All sources</option>
            {sources.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className={css.inline}>
          <span>Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} data-testid="leads-sort">
            <option value="newest">Newest</option>
            <option value="name">Name</option>
            <option value="budget">Budget</option>
          </select>
        </label>
      </div>
      {rows.length === 0 ? (
        <div className={css.empty} data-testid="leads-empty">
          <p>No leads match these filters.</p>
          <button type="button" className={css.btn} onClick={() => { setQuery(""); setStatus("all"); setSource("all"); }}>
            Clear filters
          </button>
        </div>
      ) : narrow ? (
        <ul className={css.cardList}>
          {rows.map((l) => (
            <li key={l.id}>
              <button type="button" className={css.rowCard} onClick={() => pick(l.id)} data-testid={`lead-row-${l.id}`}>
                <strong>{l.name}</strong>
                <span>{l.interest}</span>
                <span>
                  {l.status} &middot; {l.source} &middot; {relative(l.createdAt, now)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={css.tableWrap}>
          <table className={css.table}>
            <caption className={css.srOnly}>Leads</caption>
            <thead>
              <tr>
                <th scope="col">Lead</th>
                <th scope="col">Interest</th>
                <th scope="col">Source</th>
                <th scope="col">Stage</th>
                <th scope="col">Budget</th>
                <th scope="col">Agent</th>
                <th scope="col">Created</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => {
                const d = dealOf(l);
                return (
                  <tr key={l.id} className={openId === l.id ? css.rowOn : undefined}>
                    <th scope="row">
                      <button type="button" className={css.linkBtn} onClick={() => pick(l.id)} data-testid={`lead-row-${l.id}`}>
                        {l.name}
                      </button>
                      <span className={`${css.pill} ${css[`pill_${l.status}`]}`}>{l.status}</span>
                    </th>
                    <td>{l.interest}</td>
                    <td>{l.source}</td>
                    <td>{d ? stageLabel(d.stage) : l.status === "lost" ? "Lost" : "No deal"}</td>
                    <td>{audWhole(l.budget)}</td>
                    <td>
                      <span className={css.agentDot} style={{ background: agentOf(l)?.colour }} aria-hidden="true" /> {agentOf(l)?.name.split(" ")[0]}
                    </td>
                    <td>{relative(l.createdAt, now)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {open ? <LeadDrawer key={open.id} state={state} lead={open} now={now} onClose={() => onOpen(null)} onFeature={onFeature} /> : null}
    </section>
  );
}
