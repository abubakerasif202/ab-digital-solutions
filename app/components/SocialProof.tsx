import Link from "next/link";
import { Star } from "lucide-react";
import { ArrowIcon } from "../icons";
import { findProject } from "../project-data";
import { socialProofData, type SocialProofData } from "../testimonials-data";
import { SectionEyebrow } from "./SectionEyebrow";
import "../styles/social-proof.css";

interface SocialProofProps {
  id?: string;
  data?: SocialProofData;
  showHomeEyebrow?: boolean;
}

export function hasSocialProof(data: SocialProofData): boolean {
  const hasRating = Boolean(
    data.googleRating
    && data.googleRating.reviewCount > 0
    && data.googleRating.ratingValue > 0
    && data.googleRating.profileUrl,
  );
  return hasRating || data.testimonials.length > 0;
}

/**
 * Renders verified Google rating details and named client testimonials.
 * Returns `null` when no verified entries are populated so empty shells never ship.
 */
export function SocialProof({ id = "testimonials", data = socialProofData, showHomeEyebrow = false }: SocialProofProps) {
  if (!hasSocialProof(data)) return null;

  const rating = data.googleRating
    && data.googleRating.reviewCount > 0
    && data.googleRating.ratingValue > 0
    && data.googleRating.profileUrl
    ? data.googleRating
    : null;
  const headingId = `${id}-heading`;

  return (
    <section id={id} className="social-proof band-alt folio-section" aria-labelledby={headingId}>
      <div className="container">
        <header className="social-proof-head">
          <div className="folio-heading">
            {showHomeEyebrow ? <SectionEyebrow section="testimonials" /> : <p className="eyebrow folio-chapter">Client reviews</p>}
            <h2 id={headingId}>
              {rating && !data.testimonials.length ? (
                <>Rated {rating.ratingValue.toFixed(1)} on <em>Google</em></>
              ) : (
                <>What clients <em>say.</em></>
              )}
            </h2>
          </div>

          {rating && (
            <div className="social-proof-rating">
              <span className="social-proof-stars" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((index) => (
                  <Star
                    key={index}
                    size={16}
                    fill={index < Math.round(rating.ratingValue) ? "currentColor" : "none"}
                    strokeWidth={1.75}
                  />
                ))}
              </span>
              <p className="social-proof-rating-text">
                {rating.ratingValue.toFixed(1)} out of 5 from {rating.reviewCount} verified Google {rating.reviewCount === 1 ? "review" : "reviews"}
              </p>
              <a
                className="social-proof-rating-link"
                href={rating.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Read on Google <ArrowIcon />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          )}
        </header>

        {data.testimonials.length > 0 && (
          <ul className="social-proof-grid" role="list" aria-label="Google reviews">
            {data.testimonials.map((item) => {
              const project = item.projectSlug ? findProject(item.projectSlug) : undefined;
              return (
                <li key={item.id}>
                  <figure className="social-proof-card">
                    {item.source === "Google" && rating?.ratingValue === 5.0 && (
                      <span className="social-proof-card-stars" aria-hidden="true">
                        {[0, 1, 2, 3, 4].map((index) => (
                          <Star key={index} size={14} fill="currentColor" strokeWidth={1.75} />
                        ))}
                      </span>
                    )}
                    <blockquote className="social-proof-quote">
                      <p>“{item.quote}”</p>
                    </blockquote>
                    <figcaption className="social-proof-meta">
                      <p className="social-proof-author">{item.authorName}</p>
                      <p className="social-proof-role">
                        {[
                          [item.authorRole, item.company].filter(Boolean).join(", "),
                          item.source && item.source + " review",
                        ].filter(Boolean).join(" · ")}
                      </p>
                      {project && (
                        <Link className="social-proof-project" href={`/work/${project.slug}`} prefetch={false}>
                          View {project.titleName ?? project.name} case study <ArrowIcon direction="right" />
                        </Link>
                      )}
                    </figcaption>
                  </figure>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

export const ClientTestimonials = SocialProof;
