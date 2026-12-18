import type { DemoSlug } from "../demo/catalog";

export interface ExperienceMediaSet {
  screens?: Partial<Record<string, { src: string; alt: string }>>;
  desktop: string;
  admin: string;
  mobile: string;
  desktopAlt: string;
  adminAlt: string;
  mobileAlt: string;
  /** Feature regions that should switch the desktop preview frame to the Admin/Dashboard capture. */
  adminRegions: readonly string[];
  urlBar: string;
}

export const EXPERIENCE_MEDIA: Partial<Record<DemoSlug, ExperienceMediaSet>> = {
  "ember-olive": {
    screens: {
      kitchen: { src: "/demo/experience/kitchen-v2.webp", alt: "Ember & Olive kitchen tickets and preparation controls" },
      tracking: { src: "/demo/experience/tracking-v2.webp", alt: "Ember & Olive order status and progress" },
      analytics: { src: "/demo/experience/sales-v2.webp", alt: "Ember & Olive sales and busiest hours" },
    },
    "adminRegions": [
      "kitchen",
      "analytics"
    ],
    "urlBar": "/demo/ember-olive",
    "desktop": "/demo/experience/ember-olive-desktop-18.webp",
    "desktopAlt": "Ember & Olive restaurant ordering on desktop",
    "admin": "/demo/experience/ember-olive-admin-18.webp",
    "adminAlt": "Ember & Olive restaurant dashboard",
    "mobile": "/demo/experience/ember-olive-mobile-18.webp",
    "mobileAlt": "Ember & Olive restaurant ordering on mobile"
  },
  "aurel": {
    screens: {
      inspection: { src: "/demo/experience/inspection-v2.webp", alt: "AUREL inspection booking with available times" },
    },
    "adminRegions": [
      "pipeline"
    ],
    "urlBar": "/demo/aurel",
    "desktop": "/demo/experience/aurel-desktop-18.webp",
    "desktopAlt": "AUREL property search on desktop",
    "admin": "/demo/experience/aurel-admin-18.webp",
    "adminAlt": "AUREL agent CRM sales pipeline",
    "mobile": "/demo/experience/aurel-mobile-18.webp",
    "mobileAlt": "AUREL property search on mobile"
  },
  "vanta": {
    screens: {
      inventory: { src: "/demo/experience/inventory-v2.webp", alt: "VANTA inventory and stock levels" },
    },
    "adminRegions": [
      "inventory",
      "analytics"
    ],
    "urlBar": "/demo/vanta",
    "desktop": "/demo/experience/vanta-desktop-18.webp",
    "desktopAlt": "VANTA Objects storefront on desktop",
    "admin": "/demo/experience/vanta-admin-18.webp",
    "adminAlt": "VANTA Objects business dashboard",
    "mobile": "/demo/experience/vanta-mobile-18.webp",
    "mobileAlt": "VANTA Objects storefront on mobile"
  }
};
