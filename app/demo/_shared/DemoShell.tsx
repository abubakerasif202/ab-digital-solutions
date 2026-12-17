"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { demoEnquiryPath } from "../catalog";
import type { DemoCatalogEntry } from "../catalog";
import { trackDemo } from "./demo-events";
import type { DemoView } from "./types";
import styles from "./demo-shell.module.css";

interface DemoShellProps {
  demo: DemoCatalogEntry;
  view: DemoView;
  onViewChange: (view: DemoView) => void;
  onReset: () => void;
  /** Announced to assistive technology after a reset. */
  notice: string;
  children: ReactNode;
}

/**
 * The neutral AB Web Studio strip above every demo. It is the same on all three so a visitor always
 * knows they are inside a demonstration, and always has the three actions: return, reset, enquire.
 * The application below it keeps its own identity. The strip's height is published as
 * `--demo-bar-h` so an application can pin its own sticky header beneath it.
 */
export function DemoShell({ demo, view, onViewChange, onReset, notice, children }: DemoShellProps) {
  const barRef = useRef<HTMLElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const publish = () => document.documentElement.style.setProperty("--demo-bar-h", `${bar.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--demo-bar-h");
    };
  }, []);

  useEffect(() => {
    if (!confirmReset) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setConfirmReset(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmReset]);

  return (
    <div className={styles.frame} data-demo={demo.slug}>
      <a className={styles.skip} href="#demo-app">Skip to the demo</a>
      <header className={styles.bar} ref={barRef} aria-label="AB Web Studio demonstration controls">
        <div className={styles.lead}>
          <Link className={styles.back} href="/experience" prefetch={false}>
            <span aria-hidden="true">←</span> <span>Back to AB Web Studio</span>
          </Link>
          <p className={styles.label}>
            <strong>{demo.name}</strong>
            <span className={styles.badge}>Demo · fictional business · nothing is sent or charged</span>
          </p>
        </div>

        <div className={styles.controls}>
          <div className={styles.toggle} role="group" aria-label="Switch view">
            <button type="button" aria-pressed={view === "customer"} onClick={() => onViewChange("customer")}>
              {demo.customerLabel}
            </button>
            <button type="button" aria-pressed={view === "admin"} onClick={() => onViewChange("admin")}>
              {demo.adminLabel}
            </button>
          </div>

          {confirmReset ? (
            <span className={styles.confirm} role="group" aria-label="Confirm reset">
              <span>Reset to sample data?</span>
              <button type="button" className={styles.danger} autoFocus onClick={() => { setConfirmReset(false); onReset(); }}>Reset</button>
              <button type="button" onClick={() => setConfirmReset(false)}>Keep</button>
            </span>
          ) : (
            <button type="button" className={styles.ghost} onClick={() => setConfirmReset(true)}>Reset demo</button>
          )}

          <Link
            className={styles.build}
            href={demoEnquiryPath(demo.slug)}
            onClick={() => trackDemo("enquiry", demo.slug)}
            prefetch={false}
          >
            Build This for My Business
          </Link>
        </div>
      </header>
      <p className={styles.live} role="status" aria-live="polite">{notice}</p>
      <div id="demo-app" className={styles.stage} tabIndex={-1}>{children}</div>
    </div>
  );
}
