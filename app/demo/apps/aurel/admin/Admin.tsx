"use client";

import { useState } from "react";
import { startOfDay, dateTimeLabel } from "../dates";
import { unreadCount } from "../crm";
import { ADMIN_TABS, type AdminNav, type AdminTab, type AppCtx } from "../nav";
import type { AurelState } from "../types";
import { Analytics } from "./Analytics";
import { CalendarTab } from "./Calendar";
import { Commission } from "./Commission";
import { Inbox } from "./Inbox";
import { Leads } from "./Leads";
import { Performance } from "./Performance";
import { Pipeline } from "./Pipeline";
import { Properties } from "./Properties";
import css from "./admin.module.css";

interface Props {
  state: AurelState;
  nav: AdminNav;
  now: number;
  setNav: (next: AdminNav) => void;
  ctx: AppCtx & { feature: (id: string) => void };
  onBackToSite: () => void;
}

export function Admin({ state, nav, now, setNav, ctx, onBackToSite }: Props) {
  const [leadId, setLeadId] = useState<string | null>(null);
  const unread = unreadCount(state);
  const newLeads = state.leads.filter((l) => l.status === "new").length;
  const upcoming = state.events.filter((e) => e.status === "scheduled" && e.end > now).sort((a, b) => a.start - b.start).slice(0, 5);
  const go = (tab: AdminTab) => setNav({ tab, calendarDay: null, highlightEvent: null, openThread: null });
  const badge = (tab: AdminTab) => (tab === "inbox" && unread > 0 ? unread : tab === "leads" && newLeads > 0 ? newLeads : 0);

  return (
    <div className={css.root} data-testid="aurel-admin">
      <nav className={css.rail} aria-label="CRM sections">
        <p className={css.railBrand}>
          AUREL <span>CRM</span>
        </p>
        <ul>
          {ADMIN_TABS.map((t) => (
            <li key={t.id}>
              <button type="button" className={css.railBtn} aria-current={nav.tab === t.id ? "page" : undefined} onClick={() => go(t.id)} data-testid={`admin-tab-${t.id}`}>
                {t.label}
                {badge(t.id) > 0 ? <span className={css.railBadge} data-testid={`badge-${t.id}`} aria-label={`${badge(t.id)} ${t.id === "inbox" ? "unread" : "new"}`}>{badge(t.id)}</span> : null}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className={css.railLink} onClick={onBackToSite} data-testid="back-to-public">
          View public site
        </button>
      </nav>
      <main className={css.workspace} id="aurel-crm-main">
        {nav.tab === "pipeline" ? <Pipeline state={state} onFeature={ctx.feature} onOpenLead={(id) => { setLeadId(id); setNav({ ...nav, tab: "leads" }); }} /> : null}
        {nav.tab === "leads" ? <Leads state={state} now={now} openId={leadId} onOpen={setLeadId} onFeature={ctx.feature} /> : null}
        {nav.tab === "properties" ? <Properties state={state} now={now} onFeature={ctx.feature} /> : null}
        {nav.tab === "calendar" ? <CalendarTab key={`${nav.calendarDay}-${nav.highlightEvent}`} state={state} now={now} landDay={nav.calendarDay} highlightEvent={nav.highlightEvent} onFeature={ctx.feature} /> : null}
        {nav.tab === "inbox" ? <Inbox key={nav.openThread ?? "inbox"} state={state} now={now} initial={nav.openThread} onFeature={ctx.feature} /> : null}
        {nav.tab === "agents" ? <Performance state={state} /> : null}
        {nav.tab === "analytics" ? <Analytics state={state} /> : null}
        {nav.tab === "commission" ? <Commission state={state} onFeature={ctx.feature} /> : null}
      </main>
      <aside className={css.dock} aria-label="Up next">
        <h2 className={css.dockTitle}>Up next</h2>
        <ul className={css.dockList}>
          {upcoming.map((e) => (
            <li key={e.id}>
              <button type="button" className={css.dockItem} onClick={() => setNav({ tab: "calendar", calendarDay: startOfDay(e.start), highlightEvent: e.id, openThread: null })}>
                <span className={css.agentDot} style={{ background: state.agents.find((a) => a.id === e.agentId)?.colour }} aria-hidden="true" />
                <span>
                  <strong>{dateTimeLabel(e.start)}</strong>
                  <br />
                  {e.title}
                </span>
              </button>
            </li>
          ))}
          {upcoming.length === 0 ? <li className={css.colEmpty}>Nothing scheduled.</li> : null}
        </ul>
        <button type="button" className={css.dockLink} onClick={() => go("inbox")}>
          {unread} unread {unread === 1 ? "message" : "messages"}
        </button>
      </aside>
    </div>
  );
}
