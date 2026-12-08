"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { INTRO_SEEN_KEY, introTiming } from "./intro-config";

/** A brief identity accent. Content and navigation remain usable throughout. */
export function BrandIntro() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (motion.matches || matchMedia("(pointer: coarse)").matches || connection?.saveData || location.hash) return;
    const frame = requestAnimationFrame(() => {
      try {
        if (sessionStorage.getItem(INTRO_SEEN_KEY)) return;
        sessionStorage.setItem(INTRO_SEEN_KEY, "1");
        setVisible(true);
      } catch {
        // Storage can be unavailable in restricted browsing contexts.
      }
    });
    const finish = () => { cancelAnimationFrame(frame); setVisible(false); };
    const timer = window.setTimeout(finish, introTiming.maxMs);
    motion.addEventListener("change", finish);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      motion.removeEventListener("change", finish);
    };
  }, []);
  if (!visible) return null;
  return (
    <div className="brand-intro" aria-hidden="true">
      <Image src="/brand/ab-luxury-monogram.webp" width={80} height={80} alt="" unoptimized />
    </div>
  );
}
