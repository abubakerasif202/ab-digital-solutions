import { useEffect, useId, useRef, useState } from "react";
import type { DemoSlug } from "../demo/catalog";
import { EXPERIENCE_MEDIA } from "./media";
import styles from "./projects.module.css";

const dimensions = { desktop: [1440, 960], tablet: [768, 960], mobile: [390, 844] } as const;
export type PreviewDevice = keyof typeof dimensions;
export type PreviewMode = "customer" | "admin";

interface ShowcaseArtProps {
  slug: DemoSlug;
  activeRegion?: string;
  device: PreviewDevice;
  mode: PreviewMode;
  onDevice: (value: PreviewDevice) => void;
  onMode: (value: PreviewMode) => void;
}

export function ShowcaseArt({ slug, activeRegion, device, mode, onDevice, onMode }: ShowcaseArtProps) {
  const id = useId();
  const screen = activeRegion ? EXPERIENCE_MEDIA[slug]?.screens?.[activeRegion] : undefined;
  const src = screen?.src ?? `/experience-3/${slug}-${mode}-${device}.webp`;
  const [width, height] = dimensions[device];

  // Native lazy loading can fetch several screens below the fold on fast links.
  // Reserve the canvas in CSS, then request the capture just before it enters.
  const canvas = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = requestAnimationFrame(() => setReady(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setReady(true);
        observer.disconnect();
      }
    }, { rootMargin: "240px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const capture = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={src}
      src={src}
      srcSet={!screen && device === "desktop" && mode === "customer"
        ? `${src.replace(".webp", "-720.webp")} 720w, ${src} 1440w`
        : undefined}
      sizes="auto, (max-width: 960px) 90vw, 52vw"
      alt={screen?.alt ?? `${slug.replace("-", " ")}: ${mode} view on ${device}`}
      width={width}
      height={height}
      loading="lazy"
      fetchPriority="low"
      decoding="async"
    />
  );

  return (
    <>
      <div className={styles.controls} onFocusCapture={() => setReady(true)}>
        <fieldset aria-label="Application view">
          {(["customer", "admin"] as const).map((value) => (
            <label key={value}>
              <input type="radio" name={id + "-mode"} checked={value === mode} onChange={() => onMode(value)} />
              <span>{value === "admin" ? "Admin" : "Customer"}</span>
            </label>
          ))}
        </fieldset>
        <fieldset aria-label="Preview device">
          {(["desktop", "tablet", "mobile"] as const).map((value) => (
            <label key={value}>
              <input type="radio" name={id + "-device"} checked={value === device} onChange={() => onDevice(value)} />
              <span>{value[0].toUpperCase() + value.slice(1)}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <div ref={canvas} className={styles.canvas} data-mode={mode} data-device={device}>
        {ready ? capture : <noscript>{capture}</noscript>}
      </div>
    </>
  );
}
