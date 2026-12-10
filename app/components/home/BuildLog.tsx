import type { CSSProperties } from "react";
import { projects } from "../../project-data";
import { servicePages } from "../../services/service-data";

/**
 * Decorative terminal in the hero. Every line describes how this site is actually built and
 * deployed; the counts come from the project and service registries so they never drift.
 */
const lines: readonly { text: string; tone?: "ok" | "dim" | "accent" }[] = [
  { text: "$ next build", tone: "accent" },
  { text: "▲ Next.js · React · TypeScript", tone: "dim" },
  { text: "✓ Compiled successfully", tone: "ok" },
  { text: `● /work/[slug]      ${projects.length} case studies` },
  { text: `● /services/[slug]  ${servicePages.length} services` },
  { text: "ƒ /api/contact      validated · rate-limited" },
  { text: "✓ Deployed · abwebstudio.com.au", tone: "ok" },
];

export function BuildLog() {
  return (
    <div className="build-log" aria-hidden="true">
      <div className="build-log-bar">
        <span className="build-log-dot" />
        <span>Build log</span>
        <span className="build-log-live">Live</span>
      </div>
      <ol className="build-log-lines">
        {lines.map((line, index) => (
          <li key={line.text} data-tone={line.tone} style={{ "--line": index } as CSSProperties}>
            <span className="build-log-no">{String(index + 1).padStart(2, "0")}</span>
            <code>{line.text}</code>
          </li>
        ))}
      </ol>
    </div>
  );
}
