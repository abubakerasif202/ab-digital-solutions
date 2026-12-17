import { createDemoStore } from "../../_shared/demo-store";
import { buildSeed } from "./seed";
import type { AurelState } from "./types";

export const store = createDemoStore<AurelState>({
  id: "aurel",
  version: 1,
  seed: () => buildSeed(Date.now()),
});

export const resetStore = () => store.reset();
