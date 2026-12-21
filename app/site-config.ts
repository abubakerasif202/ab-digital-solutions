const optionalUrl = (value: string | undefined) => {
  const trimmed = value?.trim();
  return trimmed?.startsWith("https://") ? trimmed : undefined;
};

export const siteConfig = {
  name: "AB Web Studio",
  shortName: "AB Web Studio",
  description:
    "Sydney digital studio building premium websites, online stores and custom business systems for Australian businesses.",
  url: "https://www.abwebstudio.com.au",
  // Public contact address is canonical; server-only delivery overrides remain separate.
  email: "enquiry@abwebstudio.com.au",
  phoneDisplay: "0423 332 037",
  phoneInternational: "+61423332037",
  location: "Sydney, NSW, Australia",
  abn: "59 196 755 084",
  // Owner-confirmed Google Business Profile (short share link and canonical Knowledge Graph entity URL).
  googleBusinessProfile: {
    shareUrl: "https://share.google/B6mp6Yy8hrsZSP6kk",
    kgUrl: "https://www.google.com/search?kgmid=/g/11zddm7674",
  },
  // Only owner-confirmed profile URLs are listed (tracking parameters removed). Both can be
  // overridden with NEXT_PUBLIC_FACEBOOK_URL / NEXT_PUBLIC_INSTAGRAM_URL. 
  social: {
    linkedin: "https://www.linkedin.com/in/abubakar-asif-247908316",
    github: "https://github.com/abubakerasif202",
    facebook: optionalUrl(process.env.NEXT_PUBLIC_FACEBOOK_URL) ?? "https://www.facebook.com/abubakarasif202",
    instagram: optionalUrl(process.env.NEXT_PUBLIC_INSTAGRAM_URL) ?? "https://www.instagram.com/abubakarasif202",
  },
} as const;

export const socialProfiles = [
  ["LinkedIn", siteConfig.social.linkedin],
  ["GitHub", siteConfig.social.github],
  ["Facebook", siteConfig.social.facebook],
  ["Instagram", siteConfig.social.instagram],
] as const;

export const assetBase = "/site/ab-digital-premium/assets";
