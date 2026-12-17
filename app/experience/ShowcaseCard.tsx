"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import styles from "./experience.module.css";

export interface ShowcaseFeature {
  region: string;
  label: string;
  detail: string;
}

interface ShowcaseCardProps {
  slug: string;
  features: readonly ShowcaseFeature[];
  /** Server-rendered copy shown above the feature chips. */
  intro: ReactNode;
  /** Server-rendered buttons shown below the chips. */
  actions: ReactNode;
  /** Animated preview. Parts of it carry data-region="..." and light up for the active feature. */
  art: ReactNode;
  flip?: boolean;
}

/**
 * One showcase: copy and actions on one side, an animated device preview on the other. The feature
 * chips are the interactive preview: choosing one lights up that part of the preview and explains it.
 */
export function ShowcaseCard({ slug, features, intro, actions, art, flip }: ShowcaseCardProps) {
  const [active, setActive] = useState(0);
  const current = features[active];

  return (
    <article className={`${styles.showcase} ${flip ? styles.flip : ""}`} data-showcase={slug} data-active={current.region}>
      <div className={styles.copy}>
        {intro}
        <div className={styles.features} role="group" aria-label="Preview a feature">
          {features.map((feature, index) => (
            <button
              key={feature.region}
              type="button"
              className={styles.chip}
              aria-pressed={index === active}
              onClick={() => setActive(index)}
            >
              {feature.label}
            </button>
          ))}
        </div>
        <p className={styles.detail} aria-live="polite">{current.detail}</p>
        {actions}
      </div>
      <div className={styles.stage}>{art}</div>
    </article>
  );
}
