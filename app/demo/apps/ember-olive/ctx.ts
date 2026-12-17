"use client";

import { createContext, useContext } from "react";
import type { DemoView } from "../../_shared/types";

export interface AppContext {
  track: (kind: "feature" | "complete", id: string) => void;
  onViewChange: (view: DemoView) => void;
}

export const AppCtx = createContext<AppContext>({ track: () => {}, onViewChange: () => {} });
export const useApp = () => useContext(AppCtx);
