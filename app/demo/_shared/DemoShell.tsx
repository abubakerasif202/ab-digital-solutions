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
  const moreRef = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const resetRef = useRef<HTMLButtonElement>(null);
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

  function dismissReset() {
    setConfirmReset(false);
    requestAnimationFrame(() => resetRef.current?.focus());
  }

  return (
    <div className={styles.frame} data-demo={demo.slug}>
      <a className={styles.skip} href="#demo-app">Skip to the demo</a>
      <header
        className={styles.bar}
        ref={barRef}
        aria-label="AB Web Studio demonstration controls"
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          if (confirmReset) dismissReset();
          else if (expanded) {
            setExpanded(false);
            moreRef.current?.focus();
          }
        }}
      >
        <div className={styles.lead}>
          <Link aria-label="Back to AB Web Studio" className={styles.back} href="/experience" prefetch={false}>
            <span aria-hidden="true">←</span> <span className={styles.full}>Back to AB Web Studio</span>
          </Link>
          <p className={styles.label}>
            <strong>{demo.name}</strong>
            <span className={styles.badge}>Demo · fictional business · nothing is sent or charged</span>
          </p>
        </div>

        <div className={styles.controls}>
          <div className={styles.toggle} role="group" aria-label="Switch view">
            <button type="button" aria-pressed={view === "customer"} onClick={() => onViewChange("customer")}>
              <span className={styles.full}>{demo.customerLabel}</span>
              <span className={styles.short}>Customer</span>
            </button>
            <button type="button" aria-pressed={view === "admin"} onClick={() => onViewChange("admin")}>
              <span className={styles.full}>{demo.adminLabel}</span>
              <span className={styles.short}>Admin</span>
            </button>
          </div>

          <button
            ref={moreRef}
            className={styles.more}
            type="button"
            aria-expanded={expanded}
            aria-controls="demo-actions"
            onClick={() => {
              setConfirmReset(false);
              setExpanded(!expanded);
            }}
          >
            Demo <span aria-hidden="true">⌄</span>
          </button>
          <div className={styles.actions} id="demo-actions" data-expanded={expanded}>
            {confirmReset ? (
              <span className={styles.confirm} role="group" aria-label="Confirm reset">
                <span>Reset to sample data?</span>
                <button type="button" className={styles.danger} autoFocus onClick={() => { dismissReset(); onReset(); }}>Reset</button>
                <button type="button" onClick={dismissReset}>Keep</button>
              </span>
            ) : (
              <button type="button" ref={resetRef} className={styles.ghost} onClick={() => setConfirmReset(true)}>Reset demo</button>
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
        </div>
      </header>
      <p className={styles.live} role="status" aria-live="polite">{notice}</p>
      <div id="demo-app" className={styles.stage} tabIndex={-1}>{children}</div>
    </div>
  );
}
