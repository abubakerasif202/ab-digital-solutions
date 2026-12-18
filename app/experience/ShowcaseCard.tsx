"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { DemoSlug } from "../demo/catalog";
import { ShowcaseArt, type PreviewDevice, type PreviewMode } from "./ShowcaseArt";
import { EXPERIENCE_MEDIA } from "./media";
import project from "./projects.module.css";
import styles from "./experience.module.css";

export interface ShowcaseFeature {
  region: string;
  label: string;
  detail: string;
}

interface ShowcaseCardProps {
  slug: DemoSlug;
  features: readonly ShowcaseFeature[];
  /** Server-rendered copy shown above the feature chips. */
  intro: ReactNode;
  /** Server-rendered buttons shown below the chips. */
  actions: ReactNode;
  flip?: boolean;
  priority?: boolean;
}

/**
 * Interactive showcase card: editorial brief and launch actions paired with an animated
 * device preview. Feature chips switch live highlights and desktop
 * customer/admin views with full keyboard accessibility and smooth scroll reveal.
 */
export function ShowcaseCard({ slug, features, intro, actions, flip, priority = false }: ShowcaseCardProps) {
  const [active, setActive] = useState<number | null>(0);
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [mode, setMode] = useState<PreviewMode>("customer");
  const [visible, setVisible] = useState(priority);
  const ref = useRef<HTMLElement>(null);
  const current = active === null ? null : features[active];

  function previewFeature(index: number) {
    setActive(index);
    setMode(EXPERIENCE_MEDIA[slug]?.adminRegions.includes(features[index].region) ? "admin" : "customer");
    setDevice("desktop");
  }

  useEffect(() => {
    if (priority) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [priority]);

  return (
    <article
      ref={ref}
      className={`${project.project} ${styles.showcase} ${flip ? project.reverse : ""} ${visible ? styles.revealed : styles.entering}`}
      data-showcase={slug}
      data-active={current?.region}
    >
      <div className={styles.copy}>
        {intro}
      </div>
      <div className={`${styles.stage} ${project.preview}`}>
        <ShowcaseArt
          slug={slug}
          activeRegion={current?.region}
          mode={mode}
          device={device}
          onMode={(value) => { setMode(value); setActive(null); }}
          onDevice={(value) => { setDevice(value); setActive(null); }}
        />
      </div>
      <div className={`${styles.copy} ${project.options}`}>
        <div className={styles.features} role="group" aria-label="Preview a feature">
          {features.map((feature, index) => (
            <button
              key={feature.region}
              type="button"
              className={styles.chip}
              aria-pressed={index === active}
              onClick={() => previewFeature(index)}
            >
              {feature.label}
            </button>
          ))}
        </div>
        <p className={styles.detail} aria-live="polite">{current?.detail ?? (mode === "admin" ? "Explore the admin panel to try the team tools." : "Launch the demo to try the customer experience.")}</p>
        {actions}
      </div>
    </article>
  );
}
