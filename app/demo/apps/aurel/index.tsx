"use client";

import { useRef, useState } from "react";
import type { DemoAppProps } from "../../_shared/types";
import { useNow } from "../../_shared/hooks";
import { Admin } from "./admin/Admin";
import { Customer } from "./customer/Customer";
import { startOfDay } from "./dates";
import type { AdminNav, AppCtx, Route } from "./nav";
import { DEFAULT_FILTERS, type Filters } from "./search";
import { resetStore, store } from "./store";
import type { AurelState } from "./types";

const FIRST_NAV: AdminNav = { tab: "pipeline", calendarDay: null, highlightEvent: null, openThread: null };

function AdminRoot({ state, nav, setNav, ctx, stamp, onBack }: { state: AurelState; nav: AdminNav; setNav: (n: AdminNav) => void; ctx: AppCtx & { feature: (id: string) => void }; stamp: number; onBack: () => void }) {
  // The live clock is isolated here so only the CRM re-renders each second.
  const clock = useNow();
  return <Admin state={state} nav={nav} now={clock || stamp} setNav={setNav} ctx={ctx} onBackToSite={onBack} />;
}

export default function AurelApp(props: DemoAppProps) {
  const { view, onViewChange, track } = props;
  const state = store.use();
  const [route, setRoute] = useState<Route>({ name: "home" });
  const [stamp, setStamp] = useState(0);
  const [curtain, setCurtain] = useState(0);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [nav, setNav] = useState<AdminNav>(FIRST_NAV);
  const seen = useRef(new Set<string>());

  const ctx: AppCtx & { feature: (id: string) => void } = {
    track,
    onViewChange: (v) => {
      setStamp(Date.now());
      onViewChange(v);
    },
    feature: (id) => {
      if (seen.current.has(id)) return;
      seen.current.add(id);
      track("feature", id);
    },
  };

  function navigate(next: Route) {
    const fromProperty = route.name === "property";
    setStamp(Date.now());
    setRoute(next);
    if (next.name === "property" || fromProperty) setCurtain((c) => c + 1);
    window.scrollTo({ top: 0 });
  }

  function seeCalendar(eventId: string, start: number) {
    setNav({ tab: "calendar", calendarDay: startOfDay(start), highlightEvent: eventId, openThread: null });
    ctx.onViewChange("admin");
    window.scrollTo({ top: 0 });
  }

  if (view === "admin") {
    return <AdminRoot state={state} nav={nav} setNav={setNav} ctx={ctx} stamp={stamp} onBack={() => ctx.onViewChange("customer")} />;
  }
  return <Customer state={state} route={route} stamp={stamp} navigate={navigate} filters={filters} setFilters={setFilters} ctx={ctx} onSeeCalendar={seeCalendar} curtain={curtain} />;
}

export function resetDemo() {
  resetStore();
}
