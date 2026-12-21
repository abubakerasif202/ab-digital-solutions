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
  authorRole: string;
  company: string;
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
 * TODO(AB): Add 2–3 verified, named client testimonials with client approval, e.g.:
 *
 *   testimonials: [
 *     {
 *       id: "client-slug",
 *       quote: "Exact client quote.",
 *       authorName: "Full Name",
 *       authorRole: "Director",
 *       company: "Company Name",
 *       projectSlug: "on-call-trailers",
 *       source: "Google",
 *       datePublished: "2026-12-22",
 *     },
 *   ],
 */
export const socialProofData: SocialProofData = {
  googleRating: {
    ratingValue: 5.0,
    reviewCount: 4,
    profileUrl: "https://share.google/B6mp6Yy8hrsZSP6kk",
    verifiedDate: "2026-12-22",
  },
  testimonials: [],
};
