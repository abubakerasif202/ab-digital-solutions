import { SectionEyebrow } from "./SectionEyebrow";
import { serviceDelivery } from "../services/service-data";

const steps = serviceDelivery["web-design-sydney"].steps;
const deliverables = [
  "A brief covering your audience, goals and what the site needs to do.",
  "A sitemap, page plan and visual direction for the key pages.",
  "A responsive build reviewed across phones, tablets and desktops.",
  "Launch checks, handover and optional ongoing support.",
] as const;

export function ProcessSection() {
  return (
    <section className="folio-process band-white folio-section" id="process" aria-labelledby="process-heading">
      <div className="container">
        <header className="folio-chapter-head">
          <div className="folio-heading">
            <SectionEyebrow section="process" />
            <h2 id="process-heading">How the process <em>works.</em></h2>
            <p className="content-lead">
              A straightforward four-step process so you know what happens next and what you receive at each stage.
            </p>
          </div>
        </header>
        <ol className="process-grid" role="list">
          {steps.map(([name, description], index) => (
            <li key={name} className="process-step">
              <span className="process-num" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <h3>{name}</h3>
              <p>{description}</p>
              <p className="folio-deliverable">
                <span className="process-deliv-label">You receive</span>
                {deliverables[index]}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
