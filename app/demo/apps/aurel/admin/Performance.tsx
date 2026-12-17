"use client";

import { audCompact, audWhole } from "../../../_shared/format";
import { agentStats } from "../crm";
import type { AurelState } from "../types";
import { BarChart, LineChart } from "./charts";
import css from "./admin.module.css";

const MONTHS = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function Performance({ state }: { state: AurelState }) {
  const stats = agentStats(state);
  return (
    <section className={css.pane} aria-labelledby="perf-title">
      <div className={css.toolbar}>
        <h2 id="perf-title" className={css.paneTitle}>
          Agent performance
        </h2>
      </div>
      <div className={css.tableWrap}>
        <table className={css.table} data-testid="leaderboard">
          <caption className={css.srOnly}>Leaderboard by sales value</caption>
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Agent</th>
              <th scope="col">Sales</th>
              <th scope="col">Sales value</th>
              <th scope="col">Pipeline</th>
              <th scope="col">Conversion</th>
              <th scope="col">Appraisals</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s, i) => {
              const a = state.agents.find((x) => x.id === s.agentId);
              return (
                <tr key={s.agentId}>
                  <td>{i + 1}</td>
                  <th scope="row">
                    <span className={css.agentDot} style={{ background: a?.colour }} aria-hidden="true" /> {a?.name}
                  </th>
                  <td>{s.salesCount}</td>
                  <td>{audWhole(s.salesValue)}</td>
                  <td>{audCompact(s.pipeline)}</td>
                  <td>{Math.round(s.conversion * 100)}%</td>
                  <td>{s.appraisals}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className={css.chartGrid}>
        <LineChart title="Sales value by month" labels={MONTHS} format={audCompact} summary="Sales value per agent over the last six months" series={state.agents.map((a) => ({ name: a.name.split(" ")[0], values: a.monthly, colour: a.colour }))} />
        <BarChart title="Weighted pipeline by agent" format={audCompact} summary="Weighted open pipeline value for each agent" data={stats.map((s) => ({ label: state.agents.find((a) => a.id === s.agentId)?.name.split(" ")[0] ?? "", value: Math.round(s.weighted), colour: state.agents.find((a) => a.id === s.agentId)?.colour }))} />
      </div>
    </section>
  );
}
