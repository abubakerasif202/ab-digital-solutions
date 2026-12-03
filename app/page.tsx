import "./styles/cinematic.css";
import "./styles/ruby-cinematic.css";
import "./styles/ruby-kinetic.css";
import "./styles/ruby-mobile-motion.css";
import "./styles/homepage-refinement.css";
import type { Metadata } from "next";
import { preload } from "react-dom";
import AgencyHome from "./agency-home";
import "./styles/cinematic-home.css";
import { siteConfig } from "./site-config";

const homeTitle = "Website Design & Development Sydney | AB Web Studio";
const homeDescription =
  "AB Web Studio creates premium, fast and search-ready websites for Australian businesses. Custom web design, development and technical SEO in Sydney.";

// Canonical lives on each page, not the root layout, so error and 404 pages never inherit the home page's canonical.
// Page-level openGraph and twitter replace the layout's objects, so they restate the shared image.
export const metadata: Metadata = {
  title: { absolute: homeTitle },
  description: homeDescription,
  alternates: { canonical: "/" },
  openGraph: {
    title: homeTitle,
    description: homeDescription,
    url: "/",
    siteName: siteConfig.name,
    type: "website",
    locale: "en_AU",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AB Web Studio — website design and development in Sydney" }],
  },
  twitter: { card: "summary_large_image", title: homeTitle, description: homeDescription, images: ["/opengraph-image"] },
};

export default function Home() {
  preload("/cinematic/sydney-plate-harbour-mobile.webp", { as: "image", fetchPriority: "high", media: "(max-width: 900px)" });
  preload("/cinematic/sydney-plate-harbour-desktop.webp", { as: "image", fetchPriority: "high", media: "(width > 900px)" });
  return <AgencyHome currentYear={new Date().getUTCFullYear()} />;
}
