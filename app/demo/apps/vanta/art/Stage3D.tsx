"use client";

import { useRef } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { useReducedMotion } from "../../../_shared/hooks";
import { cx } from "../../../_shared/format";
import { galleryPhoto } from "../media";
import type { ArtForm, Colourway } from "../types";
import { ProductArt } from "./ProductArt";
import styles from "./stage.module.css";

/** Four views of every product: the camera angle applied to the same render. */
export const VIEWS = [
  { id: "front", label: "Front", ry: 0, rx: 0, scale: 1, ox: "50%", oy: "50%" },
  { id: "angle", label: "Three-quarter", ry: -34, rx: 6, scale: 1, ox: "50%", oy: "50%" },
  { id: "profile", label: "Profile", ry: 62, rx: 0, scale: 0.96, ox: "50%", oy: "50%" },
  { id: "detail", label: "Detail", ry: -8, rx: 4, scale: 1.9, ox: "62%", oy: "34%" },
] as const;

interface Stage3DProps {
  form: ArtForm;
  colour: Colourway;
  /** Optional product id used to resolve approved local studio photography. */
  productId?: string;
  priority?: boolean;
  /** 0 to 3, indexes VIEWS. */
  view?: number;
  /** Pointer-driven tilt. Off for thumbnails. */
  interactive?: boolean;
  /** Slow idle sway, for the product page. */
  turntable?: boolean;
  /** Number of depth layers behind the front face. */
  depth?: number;
  className?: string;
  testId?: string;
}

/**
 * A product on a studio-lit stage. Renders approved Nano Banana 3 studio photography when present
 * (switching smoothly across views and colourways with subtle pointer tilt); falls back to layered
 * SVG while assets are queued. Tilt and turntable stop under reduced motion.
 */
export function Stage3D({ form, colour, productId, priority = false, view = 0, interactive = false, turntable = false, depth = 3, className, testId }: Stage3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const v = VIEWS[view] ?? VIEWS[0];
  const motion = !reduced;
  const frame = galleryPhoto(productId, colour.id, v.id);
  const media = frame?.photo;

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive || !motion || event.pointerType === "touch") return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    ref.current?.style.setProperty("--tx", `${(x * 26).toFixed(1)}deg`);
    ref.current?.style.setProperty("--ty", `${(-y * 16).toFixed(1)}deg`);
    ref.current?.style.setProperty("--px", `${(x * -14).toFixed(1)}px`);
  };
  const onLeave = () => {
    ref.current?.style.setProperty("--tx", "0deg");
    ref.current?.style.setProperty("--ty", "0deg");
    ref.current?.style.setProperty("--px", "0px");
  };

  const style = { "--vy": `${v.ry}deg`, "--vx": `${v.rx}deg`, "--vs": v.scale, "--ox": v.ox, "--oy": v.oy } as CSSProperties;
  const layers = Array.from({ length: depth }, (_, i) => depth - i);

  if (frame && media) {
    return (
      <div className={cx(styles.stage, styles.photoStage, className)} onPointerMove={onMove} onPointerLeave={onLeave} data-testid={testId} data-colour={colour.id} data-view={v.id}>
        <div ref={ref} className={styles.photoTilt}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={media.src} srcSet={media.srcSet} sizes={priority ? (frame.crop ? "100vw" : "(max-width: 900px) 95vw, (max-width: 1360px) 49vw, 660px") : "auto, (max-width: 768px) 95vw, 45vw"}
            alt={frame.crop ? media.alt + " close-up" : media.alt}
            width={media.width}
            height={media.height}
            loading={priority ? "eager" : "lazy"}
            decoding={priority ? "sync" : "async"}
            fetchPriority={priority ? "high" : undefined}
            key={media.src}
            className={cx(styles.photoImg, frame.crop && styles.closeUp)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={cx(styles.stage, className)} onPointerMove={onMove} onPointerLeave={onLeave} data-testid={testId} data-colour={colour.id} data-view={VIEWS[view]?.id}>
      <div className={styles.light} aria-hidden="true" />
      <div className={styles.floor} aria-hidden="true" />
      <div ref={ref} className={styles.tilt} style={style}>
        <div className={cx(styles.model, turntable && motion && styles.turn)}>
          <div className={styles.shadow} aria-hidden="true" />
          {layers.map((n) => (
            <div key={n} className={styles.layer} style={{ transform: `translateZ(${-n * 9}px)` }} aria-hidden="true">
              <ProductArt form={form} c1={colour.hex} c2={colour.hex2} className={styles.back} />
            </div>
          ))}
          <div className={styles.layer}>
            <ProductArt form={form} c1={colour.hex} c2={colour.hex2} className={styles.face} />
          </div>
        </div>
      </div>
    </div>
  );
}
