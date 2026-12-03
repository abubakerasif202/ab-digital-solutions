import type { ReactNode } from "react";
// Guides reuse the service detail template, so they load the same interior styles.
import "../styles/cinematic-interiors.css";
import "../interior-compositions.css";
import "../styles/service-landing.css";

export default function GuidesLayout({ children }: { children: ReactNode }) {
  return children;
}
