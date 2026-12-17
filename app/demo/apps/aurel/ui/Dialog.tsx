"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import css from "./ui.module.css";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  variant?: "default" | "wide" | "side" | "full";
  testId?: string;
  /** Hide the visible heading (the title still labels the dialog). */
  hideTitle?: boolean;
}

/** Modal with focus trap, Escape to close and focus returned to the trigger. */
export function Dialog({ title, onClose, children, variant = "default", testId, hideTitle }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const list = () => Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = node.querySelector<HTMLElement>("[data-autofocus]") ?? list()[0] ?? node;
    first.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = list();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const head = items[0];
      const tail = items[items.length - 1];
      if (event.shiftKey && document.activeElement === head) {
        event.preventDefault();
        tail.focus();
      } else if (!event.shiftKey && document.activeElement === tail) {
        event.preventDefault();
        head.focus();
      }
    }
    node.addEventListener("keydown", onKey);
    return () => {
      node.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (previous && document.contains(previous)) previous.focus();
    };
  }, []);

  const panel = [css.dialog, variant === "wide" && css.dialogWide, variant === "full" && css.dialogFull, variant === "side" && css.dialogSide].filter(Boolean).join(" ");
  return (
    <div
      className={`${css.scrim} ${variant === "side" ? css.scrimSide : ""}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeRef.current();
      }}
    >
      <div ref={ref} className={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} data-testid={testId}>
        <div className={css.dialogHead}>
          <h2 id={titleId} className={hideTitle ? css.sr : css.dialogTitle}>
            {title}
          </h2>
          <button type="button" className={css.iconBtn} onClick={() => closeRef.current()} aria-label="Close dialog" data-testid="dialog-close">
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className={css.dialogBody}>{children}</div>
      </div>
    </div>
  );
}
