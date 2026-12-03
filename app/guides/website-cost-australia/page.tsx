import type { Metadata } from "next";
import { findGuidePage } from "../../services/landing-data";
import { LandingPageView, landingMetadata } from "../../services/LandingPageView";

function requireGuide(slug: string) {
  const guide = findGuidePage(slug);
  if (!guide) throw new Error(`guides: ${slug} is missing from guidePages`);
  return guide;
}

const guide = requireGuide("website-cost-australia");

export const metadata: Metadata = landingMetadata(guide);

export default function WebsiteCostGuidePage() {
  return <LandingPageView page={guide} />;
}
