import { useId } from "react";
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

  return (
    <>
      <div className={styles.controls}>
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
      <div className={styles.canvas} data-mode={mode} data-device={device}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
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
      </div>
    </>
  );
}
