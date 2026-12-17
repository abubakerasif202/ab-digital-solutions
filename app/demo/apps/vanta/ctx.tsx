"use client";

import { createContext, useContext } from "react";

export interface AppCtx {
  track: (kind: "feature" | "complete", id: string) => void;
  goAdmin: () => void;
  goShop: () => void;
  notify: (text: string, tone?: "info" | "signal") => void;
}

const Ctx = createContext<AppCtx | null>(null);
export const AppProvider = Ctx.Provider;

export function useApp(): AppCtx {
  const value = useContext(Ctx);
  if (!value) throw new Error("useApp outside AppProvider");
  return value;
}
