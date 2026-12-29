import type { CSSProperties } from "react";
import { SectionEyebrow } from "./SectionEyebrow";
import { serviceDelivery } from "../services/service-data";

const [brief, structure, build, launch] = serviceDelivery["web-design-sydney"].steps;
const steps = [
  [...brief, "A brief covering your audience and goals."],
  [...structure, "A sitemap and page plan."],
  ["Set the visual direction", "Choose type, colours and imagery that fit your business.", "A design direction for the key pages."],
  [...build, "A working website for review."],
  ["Check each screen size", "Check the layout and controls on phones, tablets and desktops.", "A responsive build with layout fixes applied."],
  [...launch, "Your published website."],
  ["Hand over the site", "Walk through the finished site and discuss any ongoing support you need.", "A handover and options for support."],
] as const;

export function ProcessSection() {
  return (
    <section className="folio-process band-white folio-section" id="process" data-scene="process" aria-labelledby="process-heading">
      <div className="container">
        <header className="folio-chapter-head">
          <div className="folio-heading">
            <SectionEyebrow section="process" />
            <h2 id="process-heading" data-animate="heading">How the process <em>works.</em></h2>
            <p className="content-lead">
              A straightforward seven-step process, from the first brief to handover.
            </p>
          </div>
        </header>
        <ol className="process-grid" role="list">
          {steps.map(([name, description, deliverable], index) => (
            <li
              key={name}
              className="process-step"
              data-animate="process-step"
              style={{ "--stagger": index } as CSSProperties}
            >
              <span className="process-num" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <h3>{name}</h3>
              <div className="process-step-body mobile-details--desktop">
                <p>{description}</p>
                <p className="folio-deliverable">
                  <span className="process-deliv-label">You receive</span>
                  {deliverable}
                </p>
              </div>
              <details className="mobile-details-disclosure process-step-disclosure">
                <summary>
                  <span>Step details &amp; deliverable</span>
                  <span className="faq-mark" aria-hidden="true">+</span>
                </summary>
                <div className="process-step-disclosure-body">
                  <p>{description}</p>
                  <p className="folio-deliverable">
                    <span className="process-deliv-label">You receive</span>
                    {deliverable}
                  </p>
                </div>
              </details>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
