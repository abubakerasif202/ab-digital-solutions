"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { cx } from "../../../_shared/format";
import { CloseIcon } from "./icons";
import styles from "./ui.module.css";

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  wide?: boolean;
  testId?: string;
  footer?: ReactNode;
  children: ReactNode;
}

/** A modal side panel: traps focus, closes on Escape or scrim click, and returns focus to whatever opened it. */
export function Drawer({ open, onClose, title, wide, testId, footer, children }: DrawerProps) {
  const panel = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const node = panel.current;
    const items = () => (node ? Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null) : []);
    (node?.querySelector<HTMLElement>("[data-autofocus]") ?? items()[1] ?? items()[0])?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.stopPropagation(); onCloseRef.current(); return; }
      if (event.key !== "Tab") return;
      const list = items();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      opener?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <>
      <div className={styles.scrim} onClick={onClose} aria-hidden="true" />
      <div ref={panel} className={cx(styles.drawer, styles.drawerRight, wide && styles.drawerWide)} role="dialog" aria-modal="true" aria-label={title} data-testid={testId}>
        <div className={styles.drawerHead}>
          <h2>{title}</h2>
          <button type="button" className={styles.iconBtn} onClick={onClose} aria-label={`Close ${title}`}><CloseIcon /></button>
        </div>
        <div className={styles.drawerBody}>{children}</div>
        {footer ? <div className={styles.drawerFoot}>{footer}</div> : null}
      </div>
    </>
  );
}
