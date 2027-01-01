import { currentSydneyYear } from "./current-year";
import "./styles/folio-home.css";
import "./styles/home-chapters.css";
import "./styles/harbour-details.css";
import "./styles/home-film.css";
import type { Metadata } from "next";
import localFont from "next/font/local";
import AgencyHome from "./agency-home";
import { homeFaqs } from "./components/HomeFaqSection";
import { siteConfig } from "./site-config";

const serifFont = localFont({ src: "./fonts/instrument-serif-italic.woff2", style: "italic", weight: "400", display: "swap", variable: "--film-serif-face" });

const homeTitle = "Web Design & Development Sydney | AB Web Studio";
const homeDescription =
  "AB Web Studio builds custom websites, online stores and business software in Sydney. Fast, search-ready websites built to generate enquiries across Australia.";

const monoFont = localFont({
  src: [
    { path: "./fonts/ibmplexmono-normal-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/ibmplexmono-normal-500.woff2", weight: "500", style: "normal" },
  ],
  preload: false,
  display: "swap",
  variable: "--font-ibm-mono",
});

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

const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${siteConfig.url}/#webpage`,
      url: siteConfig.url,
      name: homeTitle,
      description: homeDescription,
      inLanguage: "en-AU",
      isPartOf: { "@id": `${siteConfig.url}/#website` },
      about: { "@id": `${siteConfig.url}/#organization` },
    },
    {
      "@type": "FAQPage",
      mainEntity: homeFaqs.map(({ question, answer }) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    },
  ],
};

export default function Home() {
  return (
    <>
      <AgencyHome currentYear={currentSydneyYear()} fontClassName={`${monoFont.variable} ${serifFont.variable}`} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeSchema).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
