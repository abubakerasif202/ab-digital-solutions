import type { DemoAppProps } from "../../_shared/types";

export type Route =
  | { name: "home" }
  | { name: "buy" }
  | { name: "sell" }
  | { name: "agents"; ask?: string }
  | { name: "saved" }
  | { name: "property"; id: string };

export type AdminTab = "pipeline" | "leads" | "properties" | "calendar" | "inbox" | "agents" | "analytics" | "commission";

export interface AdminNav {
  tab: AdminTab;
  /** Start of the day the calendar should show, when jumping from a booking. */
  calendarDay: number | null;
  highlightEvent: string | null;
  openThread: string | null;
}

export interface AppCtx {
  track: DemoAppProps["track"];
  onViewChange: DemoAppProps["onViewChange"];
}

export const ADMIN_TABS: { id: AdminTab; label: string }[] = [
  { id: "pipeline", label: "Pipeline" },
  { id: "leads", label: "Leads" },
  { id: "properties", label: "Properties" },
  { id: "calendar", label: "Calendar" },
  { id: "inbox", label: "Inbox" },
  { id: "agents", label: "Agents" },
  { id: "analytics", label: "Analytics" },
  { id: "commission", label: "Commission" },
];
