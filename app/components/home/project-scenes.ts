import { projects, type Project } from "../../project-data";
import type { HeroStageProject } from "./HeroProjectStage";

const heroStageConfig = [
  {
    slug: "jufaja-homes",
    controlLabel: "Jufaja Homes",
    subjectLabel: "Custom architecture",
    imageFit: "cover",
    imagePosition: "30% top",
    backdrop: "#ECEAE4",
    // Follows the crisp architectural roofline against the sky so the cantilevered house lifts cleanly past the left frame edge.
    subjectClip: "polygon(0% 44.5%, 8.4% 33.1%, 19.9% 36.8%, 21.4% 29.8%, 27.6% 25.0%, 32.4% 22.7%, 47.4% 14.8%, 56.9% 28.6%, 56.9% 38.2%, 62.0% 41.2%, 62.0% 75.5%, 0% 75.5%)",
    breakoutOrigin: "26% 42%",
    breakoutShiftX: "-3.0%",
    breakoutShiftY: "-6.8%",
    edgePath: "M 0 434 L 135 318 L 318 353 L 343 286 L 442 250 L 518 218 L 758 142 L 910 275",
    edgeLength: 1090,
  },
  {
    slug: "maple-rentals",
    controlLabel: "Maple Rentals",
    subjectLabel: "Driver fleet",
    imageFit: "cover",
    imagePosition: "center top",
    backdrop: "#12100E",
    // Sharp art-directed crop of the studio car panel that clearly breaks past the right frame edge without jagged alpha artifacts.
    subjectClip: "inset(28.75% 5.0% 23.1% 56.7% round 14px)",
    breakoutOrigin: "78% 50%",
    breakoutShiftX: "5.2%",
    breakoutShiftY: "-5.2%",
    edgePath: "M 962 518 Q 1030 486 1094 474 Q 1168 424 1266 418 Q 1360 416 1418 456 Q 1456 474 1476 494",
    edgeLength: 620,
  },
  {
    slug: "mrk-removals-adelaide",
    controlLabel: "MRK Removals Adelaide",
    subjectLabel: "Branded removals fleet",
    imageFit: "cover",
    imagePosition: "center top",
    backdrop: "#0B1626",
    // Art-directed polygon isolating the branded MRK truck and moving boxes cleanly (excluding adjacent pink headline letters).
    subjectClip: "polygon(46.6% 24.5%, 96.5% 24.5%, 96.5% 79.2%, 44.5% 79.2%, 44.5% 47.0%, 46.6% 41.5%)",
    breakoutOrigin: "74% 48%",
    breakoutShiftX: "4.4%",
    breakoutShiftY: "-5.6%",
    edgePath: "M 726 638 L 722 504 L 748 380 Q 758 352 848 326 L 976 294 L 1068 266 L 1378 385",
    edgeLength: 960,
  },
] as const;

// Focal rectangles in the original homepage capture, expressed as percentages.
const details: Record<string, readonly [string, number, number, number, number]> = {
  "aftab-sons-transport": ["B-double freight convoy", 42, 22, 98, 72],
  "247-inventory-system": ["Stock transfer · illustrative demo", 48, 23, 96, 73],
  "adelaide-wholesale-tyres": ["Wholesale tyre catalogue", 56, 24, 95, 79],
  "247-truck-tyre-services": ["Workshop and roadside assistance", 3, 57, 45, 82],
  "gala-rentals": ["Weekly rental fleet", 48, 18, 98, 62],
  "decent-development": ["Architectural elevation", 55, 15, 98, 89],
  "milestone-development": ["Construction portfolio", 44, 18, 98, 75],
  "4-point-concrete": ["Foundation formwork", 58, 21, 98, 88],
  "1st-class-express": ["Interstate freight", 65, 39, 98, 93],
  "cheap-adelaide-removalist": ["Moving rates and branded fleet", 58, 18, 97, 69],
  "fresh-stop": ["Fresh produce catalogue", 49, 22, 98, 85],
  "pept-up-labs": ["Product spotlight · vial detail", 59, 22, 96, 78],
  "on-call-trailers": ["Compare cage, motorcycle and car trailers", 36, 31, 98, 79],
  "milestone-renovate": ["Renovation cost planner", 42, 21, 96, 85],
  "wild-pest-solutions": ["Species-led services", 41, 23, 95, 82],
  "hf-removals-adelaide": ["Truck selection", 54, 34, 98, 81],
  "zq-removals": ["Moving quote", 59, 16, 98, 89],
};

const featureDetails: Record<string, { src: string; alt: string }> = {
  "hf-removals-adelaide": { src: "/project-scenes/hf-truck-choices.webp", alt: "HR, MR and small truck options by move size" },
  "milestone-renovate": { src: "/project-scenes/renovation-estimate.webp", alt: "Renovation planner project choices and indicative estimate" },
  "wild-pest-solutions": { src: "/project-scenes/species-cards.webp", alt: "Species service cards for foxes and rabbits" },
  "zq-removals": { src: "/project-scenes/zq-quote-step.webp", alt: "Tell us about your move, with name, phone, email and moving date fields" },
  "on-call-trailers": { src: "/project-scenes/trailer-types.webp", alt: "Comparison of cage, motorcycle and car trailers by primary use and size" },
  "pept-up-labs": { src: "/project-scenes/pept-product.webp", alt: "GHK-Cu product page with vial and strength selection" },
};

export const heroProjects: HeroStageProject[] = projects.map((project: Project) => {
  const cutout = heroStageConfig.find(item => item.slug === project.slug);
  const [label, left, top, right, bottom] = details[project.slug] ?? [project.sector, 8, 15, 92, 85];
  const shot = project.slug === "wild-pest-solutions" ? project.gallery?.[1] : project.gallery?.[0];
  const camera = project.slug === "mrk-removals-adelaide" || (!shot && project.slug !== "247-inventory-system" && project.slug !== "jufaja-homes");
  const detail = featureDetails[project.slug] ?? shot;
  return {
    camera, controlLabel: project.name, subjectLabel: label, imageFit: "cover", imagePosition: "center top",
    backdrop: "#181313", subjectClip: `inset(${top}% ${100-right}% ${100-bottom}% ${left}%)`,
    breakoutOrigin: `${(left+right)/2}% ${(top+bottom)/2}%`,
    breakoutShiftX: left > 45 ? "-4%" : "4%", breakoutShiftY: "-3%",
    edgePath: "", edgeLength: 0, ...cutout, slug: project.slug, name: project.name,
    image: project.image, alt: project.alt, displayUrl: project.displayUrl, sector: project.sector,
    live: project.destination === undefined,
    poster: cutout || details[project.slug] ? `/project-scenes/${project.slug}.webp` : undefined,
    detail: camera || cutout ? undefined : detail, focalPosition: `${(left+right)/2}% ${(top+bottom)/2}%`,
  };
});
