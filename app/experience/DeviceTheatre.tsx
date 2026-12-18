"use client";

import { useState, type PointerEvent } from "react";
import { ArrowIcon } from "../icons";
import styles from "./experience.module.css";

const apps = [
  ["aurel", "AUREL"],
  ["vanta", "VANTA"],
  ["ember-olive", "Ember & Olive"],
] as const;

function follow(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  const element = event.currentTarget;
  const bounds = element.getBoundingClientRect();
  element.style.setProperty("--mx", String((event.clientX - bounds.left) / bounds.width - 0.5));
  element.style.setProperty("--my", String((event.clientY - bounds.top) / bounds.height - 0.5));
}

function reset(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--mx");
  event.currentTarget.style.removeProperty("--my");
}

export function ExploreLink() {
  return (
    <a href="#live-demos" className={`button ${styles.rubyBtn} ${styles.explore}`}
      onPointerMove={follow} onPointerLeave={reset}>
      Explore Live Demos <ArrowIcon direction="right" />
    </a>
  );
}

export function DeviceTheatre() {
  const [index, setIndex] = useState(0);
  const [slug, name] = apps[index];
  const base = `/experience-3/${slug}`;
  return (
    <div className={styles.theatre}>
      <div className={styles.rig} onPointerMove={follow} onPointerLeave={reset}>
        <div key={slug} className={styles.layers}>
          {/* These are pre-sized local WebPs, including a smaller desktop capture for phones. */}
          {/* eslint-disable @next/next/no-img-element */}
          <img className={styles.monitor} src={`${base}-customer-desktop.webp`}
            srcSet={`${base}-customer-desktop-720.webp 720w, ${base}-customer-desktop.webp 1440w`}
            sizes="(max-width: 850px) 75vw, 47vw" width="1440" height="960"
            alt={`${name} customer website`} fetchPriority="high" decoding="sync" />
          <img className={styles.pad} src={`${base}-admin-tablet-small.webp`} width="768" height="960"
            alt={`${name} administration dashboard`} fetchPriority="low" />
          <img className={styles.phone} src={`${base}-customer-mobile-small.webp`} width="390" height="844"
            alt={`${name} mobile website`} fetchPriority="low" />
          {/* eslint-enable @next/next/no-img-element */}
        </div>
      </div>
      <div role="group" aria-label="Choose an application preview" className={styles.chooser}>
        {apps.map(([id, label], i) => (
          <button type="button" key={id} aria-pressed={i === index} onClick={() => setIndex(i)}>{label}</button>
        ))}
      </div>
    </div>
  );
}
