"use client";

import { audWhole } from "../../../_shared/format";
import { STAGES, commissionFor, stageLabel, stageProbability } from "../crm";
import { store } from "../store";
import type { AurelState, Settings } from "../types";
import { BarChart } from "./charts";
import css from "./admin.module.css";

export function Commission({ state, onFeature }: { state: AurelState; onFeature: (id: string) => void }) {
  const { settings } = state;
  const live = state.deals.filter((d) => !d.lost);
  const rows = live.map((d) => ({ d, c: commissionFor(d, settings) }));
  const total = rows.reduce((s, r) => ({ gross: s.gross + r.c.gross, agent: s.agent + r.c.agentShare, weighted: s.weighted + r.c.weighted }), { gross: 0, agent: 0, weighted: 0 });
  const byStage = STAGES.map((st) => ({ label: st.label.split(" ")[0], value: Math.round(rows.filter((r) => r.d.stage === st.id).reduce((s, r) => s + r.c.weighted, 0)) }));
  const patch = (p: Partial<Settings>) => {
    onFeature("commission-settings");
    store.set((s) => ({ ...s, settings: { ...s.settings, ...p } }));
  };
  const field = (value: number, scale: number, min: number, max: number, apply: (n: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const n = Number(e.target.value);
    if (Number.isFinite(n) && n >= min && n <= max) apply(n / scale);
  };

  return (
    <section className={css.pane} aria-labelledby="com-title">
      <div className={css.toolbar}>
        <h2 id="com-title" className={css.paneTitle}>
          Commission estimates
        </h2>
        <p className={css.muted}>Estimates only, not accounting or tax advice.</p>
      </div>
      <form className={css.filters} onSubmit={(e) => e.preventDefault()} aria-label="Commission settings">
        <label className={css.inline}>
          <span>Commission rate (%)</span>
          <input type="number" step="0.05" min="0" max="10" defaultValue={+(settings.rate * 100).toFixed(2)} onChange={field(settings.rate, 100, 0, 10, (n) => patch({ rate: n }))} data-testid="com-rate" />
        </label>
        <label className={css.inline}>
          <span>Agent split (%)</span>
          <input type="number" step="1" min="0" max="100" defaultValue={Math.round(settings.split * 100)} onChange={field(settings.split, 100, 0, 100, (n) => patch({ split: n }))} data-testid="com-split" />
        </label>
        <label className={css.check}>
          <input type="checkbox" checked={settings.gst} onChange={(e) => patch({ gst: e.target.checked })} data-testid="com-gst" />
          <span>Add GST (10%) to invoices</span>
        </label>
      </form>
      <dl className={css.kpis} data-testid="com-kpis">
        <div><dt>Gross commission (open pipeline)</dt><dd>{audWhole(total.gross)}</dd></div>
        <div><dt>Agent share</dt><dd>{audWhole(total.agent)}</dd></div>
        <div><dt>Forecast (stage-weighted)</dt><dd data-testid="com-forecast">{audWhole(total.weighted)}</dd></div>
      </dl>
      <BarChart title="Weighted commission forecast by stage" format={(n) => audWhole(n)} summary="Probability-weighted commission for each pipeline stage" data={byStage} />
      <div className={css.tableWrap}>
        <table className={css.table}>
          <caption className={css.srOnly}>Commission by deal</caption>
          <thead>
            <tr><th scope="col">Deal</th><th scope="col">Stage</th><th scope="col">Price</th><th scope="col">Gross</th><th scope="col">GST</th><th scope="col">Agent share</th><th scope="col">Weighted</th></tr>
          </thead>
          <tbody>
            {rows.map(({ d, c }) => {
              const lead = state.leads.find((l) => l.id === d.leadId);
              return (
                <tr key={d.id}>
                  <th scope="row">{lead?.name}</th>
                  <td>{stageLabel(d.stage)} ({Math.round(stageProbability(d.stage) * 100)}%)</td>
                  <td>{audWhole(d.value)}</td>
                  <td>{audWhole(c.gross)}</td>
                  <td>{audWhole(c.gst)}</td>
                  <td>{audWhole(c.agentShare)}</td>
                  <td>{audWhole(c.weighted)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
