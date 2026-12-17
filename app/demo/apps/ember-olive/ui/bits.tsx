"use client";

import { useId } from "react";
import type { ReactNode } from "react";
import { ago } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import { cx } from "../../../_shared/format";
import s from "./shared.module.css";

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode;
}

/** A label, control and message wired together for screen readers. */
export function Field({ label, error, hint, children }: FieldProps) {
  const id = useId();
  const msgId = `${id}-msg`;
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>
        {label}
      </label>
      {children({ id, "aria-describedby": error || hint ? msgId : undefined, "aria-invalid": error ? true : undefined })}
      {error ? (
        <p id={msgId} className={s.err} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={msgId} className={s.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <>
      <span className={s.spinner} aria-hidden="true" />
      {label ? <span className={s.sr}>{label}</span> : null}
    </>
  );
}

/** "5 min ago", ticking. */
export function Ago({ ts }: { ts: number }) {
  const now = useNow();
  return <>{now ? ago(ts, now) : ""}</>;
}

/** Elapsed time as m:ss for tickets. */
export function Elapsed({ since }: { since: number }) {
  const now = useNow();
  const secs = Math.max(0, Math.floor(((now || since) - since) / 1000));
  return <>{`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`}</>;
}

/** Minutes from now until a timestamp, e.g. "12 min", or "now". */
export function Until({ ts }: { ts: number }) {
  const now = useNow();
  const mins = Math.round((ts - (now || ts)) / 60000);
  return <>{mins <= 0 ? "any moment now" : `${mins} min`}</>;
}

export function Badge({ tone, children }: { tone?: "ok" | "warn" | "bad" | "info"; children: ReactNode }) {
  return <span className={cx(s.badge, tone === "ok" && s.bOk, tone === "warn" && s.bWarn, tone === "bad" && s.bBad, tone === "info" && s.bInfo)}>{children}</span>;
}
