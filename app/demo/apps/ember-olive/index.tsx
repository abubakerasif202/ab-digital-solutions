"use client";

import { useMemo } from "react";
import type { DemoAppProps } from "../../_shared/types";
import { AppCtx } from "./ctx";
import { resetUi, store } from "./store";
import { Admin } from "./admin/Admin";
import { Customer } from "./customer/Customer";

export default function EmberOliveApp({ view, onViewChange, track }: DemoAppProps) {
  const ctx = useMemo(() => ({ track, onViewChange }), [track, onViewChange]);
  return <AppCtx.Provider value={ctx}>{view === "admin" ? <Admin /> : <Customer />}</AppCtx.Provider>;
}

export function resetDemo() {
  store.reset();
  resetUi();
}
