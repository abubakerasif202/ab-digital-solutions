"use client";

import { useRef, useState } from "react";
import { audCompact, audWhole } from "../../../_shared/format";
import { STAGES, moveDeal, pipelineTotals, stageLabel } from "../crm";
import { store } from "../store";
import type { AurelState, StageId } from "../types";
import css from "./admin.module.css";

interface Props {
  state: AurelState;
  onFeature: (id: string) => void;
  onOpenLead: (leadId: string) => void;
}

export function Pipeline({ state, onFeature, onOpenLead }: Props) {
  const board = useRef<HTMLDivElement>(null);
  const [agent, setAgent] = useState("all");
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<StageId | null>(null);
  const [announce, setAnnounce] = useState("");
  const deals = state.deals.filter((d) => !d.lost && (agent === "all" || d.agentId === agent));
  const totals = pipelineTotals(deals);

  function move(dealId: string, stage: StageId, via: "drag" | "menu") {
    const deal = state.deals.find((d) => d.id === dealId);
    if (!deal || deal.stage === stage) return;
    const lead = state.leads.find((l) => l.id === deal.leadId);
    store.set((s) => moveDeal(s, dealId, stage, Date.now()));
    onFeature(via === "drag" ? "pipeline-drag" : "pipeline-move");
    setAnnounce(`${lead?.name ?? "Deal"} moved to ${stageLabel(stage)}.`);
  }

  return (
    <section className={css.pane} aria-labelledby="pipe-title">
      <div className={css.toolbar}>
        <h2 id="pipe-title" className={css.paneTitle}>
          Pipeline
        </h2>
        <div className={css.stats} data-testid="pipeline-totals">
          <span>
            <strong>{totals.count}</strong> open deals
          </span>
          <span>
            <strong>{audCompact(totals.value)}</strong> total
          </span>
          <span>
            <strong>{audCompact(totals.weighted)}</strong> weighted
          </span>
        </div>
        <label className={css.inline}>
          <span>Agent</span>
          <select value={agent} onChange={(e) => setAgent(e.target.value)} data-testid="pipeline-agent-filter">
            <option value="all">All agents</option>
            {state.agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className={css.srOnly} role="status" aria-live="polite">
        {announce}
      </p>
      <label className={css.stageJump}>
        Jump to stage
        <select
          value=""
          onChange={(event) => {
            const column = board.current?.children.item(Number(event.target.value));
            if (column instanceof HTMLElement) {
              column.focus({ preventScroll: true });
              column.scrollIntoView({ block: "nearest", inline: "start" });
            }
          }}
        >
          <option value="" disabled>Choose stage</option>
          {STAGES.map((stage, index) => (
            <option key={stage.id} value={index}>{stage.label} ({deals.filter((deal) => deal.stage === stage.id).length})</option>
          ))}
        </select>
      </label>
      <div ref={board} className={css.board} data-testid="pipeline-board">
        {STAGES.map((st) => {
          const col = deals.filter((d) => d.stage === st.id);
          const sum = col.reduce((s, d) => s + d.value, 0);
          return (
            <section
              key={st.id}
              tabIndex={-1}
              className={`${css.column} ${over === st.id ? css.columnOver : ""}`}
              aria-label={`${st.label}, ${col.length} deals`}
              data-testid={`pipeline-col-${st.id}`}
              onDragOver={(e) => {
                if (dragId) {
                  e.preventDefault();
                  setOver(st.id);
                }
              }}
              onDragLeave={() => setOver((o) => (o === st.id ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                if (dragId) move(dragId, st.id, "drag");
                setDragId(null);
                setOver(null);
              }}
            >
              <header className={css.colHead}>
                <h3>{st.label}</h3>
                <span>
                  {col.length} &middot; {audCompact(sum)}
                </span>
              </header>
              <ul className={css.cards}>
                {col.map((d) => {
                  const lead = state.leads.find((l) => l.id === d.leadId);
                  const listing = state.listings.find((l) => l.id === d.listingId);
                  const ag = state.agents.find((a) => a.id === d.agentId);
                  return (
                    <li key={d.id}>
                      <article className={`${css.dealCard} ${dragId === d.id ? css.dragging : ""}`} draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", d.id); setDragId(d.id); }} onDragEnd={() => { setDragId(null); setOver(null); }} data-testid={`pipeline-card-${d.id}`}>
                        <span role="img" className={css.agentDot} style={{ background: ag?.colour }} title={ag?.name} aria-label={ag ? `Agent ${ag.name}` : "Unassigned"} />
                        <button type="button" className={css.dealName} onClick={() => lead && onOpenLead(lead.id)}>
                          {lead?.name ?? "Unknown"}
                        </button>
                        <p className={css.dealMeta}>{listing ? `${listing.address}, ${listing.suburb}` : "No property linked"}</p>
                        <p className={css.dealValue}>{audWhole(d.value)}</p>
                        <label className={css.moveLabel}>
                          <span className={css.srOnly}>Move {lead?.name} to stage</span>
                          <select value={d.stage} onChange={(e) => move(d.id, e.target.value as StageId, "menu")} data-testid={`pipeline-move-${d.id}`}>
                            {STAGES.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </article>
                    </li>
                  );
                })}
                {col.length === 0 ? <li className={css.colEmpty}>No deals here</li> : null}
              </ul>
            </section>
          );
        })}
      </div>
      <p className={css.hint}>Drag a card to another column, or use the stage menu on each card.</p>
    </section>
  );
}
