import type { Metadata } from "next";
import "./demo-fonts.css";

// Demonstrations are not pages to be found in search: only /experience is indexed.
export const metadata: Metadata = {
  title: { default: "Interactive demo", template: "%s | Interactive demo | AB Web Studio" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function DemoLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <>{children}</>;
}
