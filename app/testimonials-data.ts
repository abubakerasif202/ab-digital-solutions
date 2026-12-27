import type { Project } from "./project-data";

export interface VerifiedGoogleRating {
  /** Verified average star rating (e.g. 5.0), strictly matching Google Business Profile. */
  ratingValue: number;
  /** Verified total number of published Google reviews. */
  reviewCount: number;
  /** Direct HTTPS URL to the AB Web Studio Google Business Profile reviews page. */
  profileUrl: string;
  /** ISO date (YYYY-MM-DD) the owner last verified these figures. */
  verifiedDate: string;
}

export interface ClientTestimonial {
  id: string;
  /** Exact, unedited quote supplied or approved by the client. */
  quote: string;
  authorName: string;
  authorRole?: string;
  company?: string;
  /** Optional canonical slug from `app/project-data.ts` to link to the case study. */
  projectSlug?: Project["slug"];
  source?: "Google" | "Direct";
  datePublished?: string;
}

export interface SocialProofData {
  googleRating: VerifiedGoogleRating | null;
  testimonials: readonly ClientTestimonial[];
}

/**
 * Verified client social proof for AB Web Studio.
 *
 * The SocialProof component automatically hides itself while `googleRating` is `null`
 * and `testimonials` is empty. Never populate placeholder, sample, or unverified entries.
 *
 * `googleRating` was verified from the owner's live Google Business Profile screenshot on 2026-12-22
 * (5.0 average from 4 Google reviews).
 *
 * Review wording from owner-supplied Google Maps screenshots, 27 December 2026.
 */
export const socialProofData: SocialProofData = {
  googleRating: {
    ratingValue: 5.0,
    reviewCount: 4,
    profileUrl: "https://share.google/B6mp6Yy8hrsZSP6kk",
    verifiedDate: "2026-12-22",
  },
  testimonials: [
    {
      id: "ahmed-naseer",
      authorName: "Ahmed Naseer",
      quote: "Excellent service from AB Web Studio. They were professional, responsive and easy to work with from start to finish. The website looks modern, loads smoothly and was designed exactly around what we needed. Communication was clear throughout, and they were always willing to make changes and improve the details.\nHighly recommended for anyone looking for a professional website, redesign or online business presence. Great quality work and reliable service.",
      source: "Google",
    },
    {
      id: "julian",
      authorName: "Julian",
      quote: "Very polite and friendly staff amazing services",
      source: "Google",
    },
    {
      id: "umer-aftab",
      authorName: "UMER AFTAB",
      quote: "The best in the market .Highly recomended✨",
      source: "Google",
    },
  ],
};
