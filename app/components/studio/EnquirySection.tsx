import Link from "next/link";
import type { ReactNode } from "react";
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
  children: ReactNode;
}

const whatsappHref = `https://wa.me/${siteConfig.phoneInternational.replace("+", "")}`;

export function EnquirySection({ id, index, showIndex = true, showNextSteps = false, headingAs: Heading = "h2", before, children }: EnquirySectionProps) {
  return (
    <section className="studio-enquiry folio-grain" id={id} aria-labelledby="contact-heading" data-conversion-area>
      <div className="container studio-split--enquiry folio-grid">
        <div className="studio-enquiry-copy folio-heading">
          {before}
          {showIndex && (
            <p className="eyebrow folio-chapter">
              <span>
                {index && <span aria-hidden="true">{`${index} / `}</span>}
                Correspondence
              </span>
            </p>
          )}
          <Heading id="contact-heading">{Heading === "h1" ? <>Contact AB Web Studio <span>about <em>your project.</em></span></> : <>Tell us <span>about <em>your project.</em></span></>}</Heading>
          <p className="content-lead">A few lines will do. Share what you’re building, and we’ll suggest where to start.</p>
          <ul className="studio-contact-rows" aria-label="Contact directly" role="list">
            <li><a href={`tel:${siteConfig.phoneInternational}`}><span>Call</span><strong>{siteConfig.phoneDisplay}</strong><ArrowIcon direction="right" /></a></li>
            <li><a href={`mailto:${siteConfig.email}`}><span>Email</span><strong className="studio-contact-email">{siteConfig.email}</strong><ArrowIcon direction="right" /></a></li>
            <li><a href={whatsappHref} target="_blank" rel="noopener noreferrer"><span>WhatsApp</span><strong>Message directly</strong><ArrowIcon /><span className="sr-only"> (opens in a new tab)</span></a></li>
            <li><a href={siteConfig.googleBusinessProfile.shareUrl} target="_blank" rel="noopener noreferrer"><span>Google</span><strong>View Business Profile</strong><ArrowIcon /><span className="sr-only"> (opens in a new tab)</span></a></li>
          </ul>
          <p className="studio-enquiry-location">Sydney, NSW <span aria-hidden="true">/</span> Working Australia-wide</p>
          {showNextSteps && <Link className="text-link" href="/guides/website-cost-australia" prefetch={false}>Read the pricing guide <ArrowIcon /></Link>}
        </div>
        <div className="studio-enquiry-form paper">{children}</div>
      </div>
    </section>
  );
}
