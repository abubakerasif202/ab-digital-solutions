import Link from "next/link";
import type { ReactNode } from "react";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { ArrowIcon } from "../../icons";
import { siteConfig } from "../../site-config";
import "../../styles/folio-enquiry.css";

interface EnquirySectionProps {
  id?: string;
  index?: string;
  showIndex?: boolean;
  showNextSteps?: boolean;
  headingAs?: "h1" | "h2";
  before?: ReactNode;
  heading?: ReactNode;
  children: ReactNode;
}

const whatsappHref = `https://wa.me/${siteConfig.phoneInternational.replace("+", "")}`;

export function EnquirySection({ id, index, showIndex = true, showNextSteps = false, headingAs: Heading = "h2", before, heading, children }: EnquirySectionProps) {
  return (
    <section className="studio-enquiry band-subtle" id={id} data-scene="contact" aria-labelledby="contact-heading" data-conversion-area>
      <div className="container studio-split--enquiry">
        <div className="studio-enquiry-copy folio-heading">
          {before}
          {showIndex && (
            <p className="eyebrow folio-chapter">
              <span>
                {index && <span aria-hidden="true">{`${index} / `}</span>}
                Free quote
              </span>
            </p>
          )}
          <Heading id="contact-heading" data-animate={Heading === "h1" ? undefined : "heading"}>
            {Heading === "h1"
              ? <>Request a <em>free quote.</em></>
              : heading ?? <>Ready to generate more enquiries? <em>Get a free quote.</em></>}
          </Heading>
          <p className="content-lead">
            Tell me what your business needs in a few sentences. I’ll review it directly and reply with a clear recommendation and next step.
          </p>
          <ul className="studio-contact-rows" aria-label="Contact directly" role="list">
            <li>
              <a href={`tel:${siteConfig.phoneInternational}`}>
                <span className="contact-row-label"><Phone size={16} aria-hidden="true" /> Call</span>
                <strong>{siteConfig.phoneDisplay}</strong>
                <ArrowIcon direction="right" />
              </a>
            </li>
            <li>
              <a href={`mailto:${siteConfig.email}`}>
                <span className="contact-row-label"><Mail size={16} aria-hidden="true" /> Email</span>
                <strong className="studio-contact-email">{siteConfig.email}</strong>
                <ArrowIcon direction="right" />
              </a>
            </li>
            <li>
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <span className="contact-row-label"><MessageCircle size={16} aria-hidden="true" /> WhatsApp</span>
                <strong>Message directly</strong>
                <ArrowIcon /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
            <li>
              <a href={siteConfig.googleBusinessProfile.shareUrl} target="_blank" rel="noopener noreferrer">
                <span className="contact-row-label">Google</span>
                <strong>View Business Profile</strong>
                <ArrowIcon /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          </ul>
          <p className="studio-enquiry-location">Sydney, NSW · Working Australia-wide</p>
          {showNextSteps && (
            <Link className="text-link" href="/guides/website-cost-australia" prefetch={false}>
              Read the website cost guide <ArrowIcon direction="right" />
            </Link>
          )}
        </div>
        <div className="studio-enquiry-form">{children}</div>
      </div>
    </section>
  );
}
