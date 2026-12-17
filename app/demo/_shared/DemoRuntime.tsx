"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { findDemo } from "../catalog";
import type { DemoSlug } from "../catalog";
import { DemoShell } from "./DemoShell";
import { trackDemo } from "./demo-events";
import { demoLoaders } from "./registry";
import type { DemoAppModule, DemoAppProps, DemoView } from "./types";
import styles from "./demo-runtime.module.css";

/** The view lives in `?view=admin`, so the admin panel is linkable. Read through an external store so the first render matches the server. */
const viewListeners = new Set<() => void>();
const subscribeView = (listener: () => void) => {
  viewListeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    viewListeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
};
const readView = (): DemoView => (new URLSearchParams(window.location.search).get("view") === "admin" ? "admin" : "customer");
const serverView = (): DemoView => "customer";

interface LoadResult { key: string; mod?: DemoAppModule; failed?: boolean }

/**
 * Loads one demo application on demand, owns the customer/admin view and the reset, and wraps the
 * application in the shared shell.
 */
export function DemoRuntime({ slug }: { slug: DemoSlug }) {
  const demo = findDemo(slug);
  const view = useSyncExternalStore(subscribeView, readView, serverView);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [notice, setNotice] = useState("");
  const loadKey = `${slug}:${attempt}`;

  useEffect(() => {
    trackDemo("launch", slug);
  }, [slug]);

  useEffect(() => {
    if (view === "admin") trackDemo("admin", slug);
  }, [view, slug]);

  useEffect(() => {
    let active = true;
    demoLoaders[slug]().then(
      (mod) => { if (active) setResult({ key: loadKey, mod }); },
      () => { if (active) setResult({ key: loadKey, failed: true }); },
    );
    return () => { active = false; };
  }, [slug, loadKey]);

  const changeView = useCallback((next: DemoView) => {
    const url = new URL(window.location.href);
    if (next === "admin") url.searchParams.set("view", "admin");
    else url.searchParams.delete("view");
    window.history.replaceState(null, "", url);
    viewListeners.forEach((listener) => listener());
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const track = useCallback<DemoAppProps["track"]>((kind, id) => trackDemo(kind, slug, id), [slug]);

  const current = result?.key === loadKey ? result : null;
  const mod = current?.mod;

  const reset = useCallback(() => {
    mod?.resetDemo();
    setResetKey((key) => key + 1);
    setNotice("");
    window.setTimeout(() => setNotice("Demo reset to its sample data."), 30);
  }, [mod]);

  if (!demo) return null;
  const App = mod?.default;

  return (
    <DemoShell demo={demo} view={view} onViewChange={changeView} onReset={reset} notice={notice}>
      {App ? (
        <App key={resetKey} view={view} onViewChange={changeView} track={track} />
      ) : current?.failed ? (
        <div className={styles.state} role="alert">
          <h1>The demo did not load</h1>
          <p>Check your connection and try again. Nothing was lost; the demo keeps its data in this browser.</p>
          <button type="button" onClick={() => setAttempt((count) => count + 1)}>Try again</button>
        </div>
      ) : (
        <div className={styles.state} role="status">
          <span className={styles.spinner} aria-hidden="true" />
          <p>Loading {demo.name}…</p>
        </div>
      )}
    </DemoShell>
  );
}
