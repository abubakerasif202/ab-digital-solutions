"use client";

import { useId, type ReactNode } from "react";
import css from "./ui.module.css";

interface BaseProps {
  label: string;
  error?: string;
  hint?: string;
  testId?: string;
}

interface TextProps extends BaseProps {
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "tel" | "number" | "date" | "time" | "search";
  autoComplete?: string;
  placeholder?: string;
  multiline?: boolean;
  required?: boolean;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  inputMode?: "text" | "numeric" | "decimal" | "tel" | "email";
}

export function TextField({ label, error, hint, testId, value, onChange, type = "text", autoComplete, placeholder, multiline, required, min, max, step, inputMode }: TextProps) {
  const id = useId();
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  const common = { id, value, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy, "data-testid": testId, required, placeholder } as const;
  return (
    <div className={css.field}>
      <label htmlFor={id} className={css.label}>
        {label}
      </label>
      {multiline ? (
        <textarea className={css.textarea} {...common} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={css.input} {...common} type={type} autoComplete={autoComplete} min={min} max={max} step={step} inputMode={inputMode} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint ? (
        <p id={`${id}-hint`} className={css.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-err`} className={css.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface SelectProps extends BaseProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  /** Hide the visible label but keep it for screen readers. */
  hideLabel?: boolean;
}

export function SelectField({ label, error, hint, testId, value, onChange, options, hideLabel }: SelectProps) {
  const id = useId();
  return (
    <div className={css.field}>
      <label htmlFor={id} className={hideLabel ? css.sr : css.label}>
        {label}
      </label>
      <select id={id} className={css.select} value={value} data-testid={testId} aria-invalid={error ? true : undefined} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint ? <p className={css.hint}>{hint}</p> : null}
      {error ? (
        <p className={css.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function DemoNote({ children }: { children?: ReactNode }) {
  return <p className={css.demoNote}>{children ?? "Demo only: nothing is sent. Details stay in this browser."}</p>;
}

export function Spinner() {
  return <span className={css.spinner} aria-hidden="true" />;
}

export const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const Live = ({ children }: { children?: ReactNode }) => (
  <p className={css.sr} role="status" aria-live="polite">
    {children}
  </p>
);
