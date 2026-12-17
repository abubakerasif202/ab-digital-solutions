import type { ComponentType } from "react";
import type { DemoEventKind } from "./demo-events";

export type DemoView = "customer" | "admin";

/** What the shell hands every demo application. */
export interface DemoAppProps {
  view: DemoView;
  /** Switch between the customer site and the admin panel (the shell's toggle does the same). */
  onViewChange: (view: DemoView) => void;
  /**
   * Report a meaningful interaction. Use "feature" with a short kebab-case id for a feature the
   * visitor tried (e.g. "add-to-cart") and "complete" with an id for a finished workflow
   * (e.g. "order-placed"). Each id is sent once per page load.
   */
  track: (kind: Extract<DemoEventKind, "feature" | "complete">, id: string) => void;
}

/** What each `app/demo/apps/<slug>/index.tsx` module must export. */
export interface DemoAppModule {
  default: ComponentType<DemoAppProps>;
  /** Restore the seeded sample data (the shell's "Reset demo" button calls this). */
  resetDemo: () => void;
}
