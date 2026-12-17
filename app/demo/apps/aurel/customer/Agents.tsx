"use client";

import { audCompact } from "../../../_shared/format";
import type { Agent } from "../types";
import css from "./customer.module.css";

interface Props {
  agents: Agent[];
  onAsk: (agentId: string) => void;
}

export function Agents({ agents, onAsk }: Props) {
  return (
    <section className={css.section} aria-labelledby="agents-title">
      <header className={css.pageHead}>
        <p className={css.eyebrowDark}>The people behind AUREL</p>
        <h1 id="agents-title" className={css.pageTitle}>
          Our <em>agents</em>
        </h1>
      </header>
      <div className={css.agentGrid}>
        {agents.map((a) => (
          <article key={a.id} className={css.agentCard} data-testid={`agent-card-${a.id}`}>
            <span className={css.agentAvatar} style={{ background: a.colour }} aria-hidden="true">
              {a.initials}
            </span>
            <h2 className={css.agentCardName}>{a.name}</h2>
            <p className={css.agentCardRole}>{a.role}</p>
            <p className={css.agentCardBio}>{a.bio}</p>
            <dl className={css.agentStats}>
              <div>
                <dt>Sold</dt>
                <dd>{a.salesCount}</dd>
              </div>
              <div>
                <dt>Sales value</dt>
                <dd>{audCompact(a.salesValue)}</dd>
              </div>
              <div>
                <dt>Suburbs</dt>
                <dd>{a.suburbs.join(", ")}</dd>
              </div>
            </dl>
            <p className={css.agentPhone}>
              {a.phone} &middot; {a.email}
            </p>
            <button type="button" className={css.primary} onClick={() => onAsk(a.id)} data-testid={`ask-${a.id}`}>
              Ask {a.name.split(" ")[0]}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
