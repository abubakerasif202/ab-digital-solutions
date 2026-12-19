import type { ReactNode } from "react";

export function HomeServiceGroup({ title, description, initiallyOpen, index, children }: {
  title: string;
  description: string;
  initiallyOpen: boolean;
  index: number;
  children: ReactNode;
}) {
  return (
    <details open={initiallyOpen || undefined}>
      <summary><span className="folio-index" aria-hidden="true">{String(index).padStart(2, "0")}</span><span>{title}</span><span className="folio-disclosure-mark" aria-hidden="true" /></summary>
      <div className="folio-discipline-body"><p>{description}</p><ul role="list">{children}</ul></div>
    </details>
  );
}
