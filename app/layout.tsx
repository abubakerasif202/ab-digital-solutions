import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { AnchorSettle } from "./components/AnchorSettle";
import { AttributionCapture } from "./components/AttributionCapture";
import { PointerFX } from "./components/PointerFX";
import { folio } from "./folio";
import { siteConfig } from "./site-config";
import { servicePages } from "./services/service-data";
import { WebVitals } from "./web-vitals";
import "./globals.css";
import "./motion.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  title: {
    default: "AB Web Studio | Web Design Studio in Sydney",
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "web design Sydney",
    "website development Australia",
    "Sydney web design agency",
    "SEO services Australia",
    "small business websites Sydney",
    "AB Web Studio",
  ],
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  category: "Web design and development",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Web Design Sydney & Custom Business Systems | AB Web Studio",
    description: siteConfig.description,
    url: "/",
    siteName: siteConfig.name,
    type: "website",
    locale: "en_AU",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AB Web Studio — websites and custom business systems" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Web Design Sydney | AB Web Studio",
    description: siteConfig.description,
    images: ["/opengraph-image"],
  },
  icons: {
    icon: [
      { url: "/brand/ab-luxury-mark-32.png", type: "image/png", sizes: "32x32" },
      { url: "/brand/ab-luxury-mark-64.png", type: "image/png", sizes: "64x64" },
    ],
    shortcut: "/brand/ab-luxury-mark-32.png",
    apple: "/brand/ab-luxury-mark-180.png",
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: folio.ink,
  colorScheme: "dark",
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["Organization", "ProfessionalService"],
      "@id": `${siteConfig.url}/#organization`,
      name: siteConfig.name,
      url: siteConfig.url,
      logo: `${siteConfig.url}/brand/ab-luxury-mark-512.png`,
      image: `${siteConfig.url}/opengraph-image`,
      description: siteConfig.description,
      telephone: siteConfig.phoneInternational,
      email: siteConfig.email,
      // Service-area business: no street address is published, only the city and the country served.
      areaServed: [
        { "@type": "City", name: "Sydney" },
        { "@type": "Country", name: "Australia" },
        { "@type": "AdministrativeArea", name: "Western Sydney" },
      ],
      sameAs: [siteConfig.social.linkedin, siteConfig.social.github, siteConfig.social.facebook, siteConfig.social.instagram].filter((url): url is string => Boolean(url)),
      address: {
        "@type": "PostalAddress",
        addressLocality: "Sydney",
        addressRegion: "NSW",
        addressCountry: "AU",
      },
      contactPoint: {
        "@type": "ContactPoint",
        telephone: siteConfig.phoneInternational,
        email: siteConfig.email,
        contactType: "sales",
        areaServed: "AU",
        availableLanguage: "English",
      },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Digital services",
        itemListElement: servicePages.map(({ title: name }) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name },
        })),
      },
    },
    {
      "@type": "Person",
      "@id": `${siteConfig.url}/#founder`,
      name: "Abubakar Asif",
      jobTitle: "Founder & Lead Developer",
      worksFor: { "@id": `${siteConfig.url}/#organization` },
      sameAs: [siteConfig.social.github, siteConfig.social.linkedin],
    },
    {
      "@type": "WebSite",
      "@id": `${siteConfig.url}/#website`,
      url: siteConfig.url,
      name: siteConfig.name,
      description: siteConfig.description,
      inLanguage: "en-AU",
      publisher: { "@id": `${siteConfig.url}/#organization` },
    },
  ],
};

const sansFont = localFont({
  src: "./fonts/schibsted-grotesk.woff2",
  weight: "400 700",
  display: "swap",
  variable: "--font-sans",
});

const displayFont = localFont({
  src: [
    { path: "./fonts/instrument-serif.woff2", weight: "400", style: "normal" },
    { path: "./fonts/instrument-serif-italic.woff2", weight: "400", style: "italic" },
  ],
  adjustFontFallback: "Times New Roman",
  display: "swap",
  variable: "--font-display",
});

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-AU" data-scroll-behavior="smooth" className={`${sansFont.variable} ${displayFont.variable}`}>
      <body id="top">
        <WebVitals />
        <AttributionCapture />
        <AnchorSettle />
        <PointerFX />
        {children}
        {process.env.NODE_ENV !== "development" && <SpeedInsights />}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        />
      </body>
    </html>
  );
}
