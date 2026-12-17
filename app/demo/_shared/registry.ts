import type { DemoSlug } from "../catalog";
import type { DemoAppModule } from "./types";

/** One lazy loader per demo, so a visitor only downloads the application they open. */
export const demoLoaders: Record<DemoSlug, () => Promise<DemoAppModule>> = {
  "ember-olive": () => import("../apps/ember-olive"),
  aurel: () => import("../apps/aurel"),
  vanta: () => import("../apps/vanta"),
};
