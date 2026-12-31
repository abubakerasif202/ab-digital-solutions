import type { Project } from "../project-data";

// Only publish reviewed screenshots. Never infer a handset view from desktop art.
const studioMobile = new Set([
  "1st-class-express", "247-truck-tyre-services", "4-point-concrete",
  "adelaide-wholesale-tyres", "aftab-sons-transport", "cheap-adelaide-removalist",
  "decent-development", "fresh-stop", "gala-rentals", "maple-rentals",
  "milestone-development", "milestone-renovate",
]);

const scrolling = new Set([
  "on-call-trailers",
  "1st-class-express",
  "247-truck-tyre-services",
  "4-point-concrete",
  "adelaide-wholesale-tyres",
  "aftab-sons-transport",
  "cheap-adelaide-removalist",
  "decent-development",
  "fresh-stop",
  "gala-rentals",
  "hf-removals-adelaide",
  "maple-rentals",
  "milestone-development",
  "milestone-renovate",
  "mrk-removals-adelaide",
  "wild-pest-solutions",
  "zq-removals",
]);
const phones = new Set(["247-inventory-system"]);

export function getDeviceShots(project: Project) {
  const { slug } = project;
  return {
    mobile: project.gallery?.find(shot => shot.src.endsWith("-mobile.webp"))?.src ??
      (studioMobile.has(slug) ? `/studio/mobile/${slug}-mobile.webp` :
        phones.has(slug) ? `/portfolio-devices/${slug}-mobile.webp` : undefined),
    scroll: scrolling.has(slug) ? `/portfolio-devices/${slug}.webp` : undefined,
  };
}
