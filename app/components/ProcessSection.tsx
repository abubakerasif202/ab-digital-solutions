import { SectionEyebrow } from "./SectionEyebrow";
import { serviceDelivery } from "../services/service-data";
import { Reveal } from "./motion/Reveal";

const steps = serviceDelivery["web-design-sydney"].steps;
const deliverables = [
  "A brief covering your audience and what the site needs to do.",
  "A sitemap, page plan and visual direction for the key pages.",
  "A responsive build, reviewed across phones, tablets and desktops.",
  "Launch checks and a handover.",
] as const;

export function ProcessSection() {
  return (
    <section className="folio-process folio-section folio-grain" id="process" aria-labelledby="process-heading">
      <div className="container folio-grid">
        <header className="folio-heading">
          <SectionEyebrow section="process" />
          <Reveal as="h2" id="process-heading">From brief <em>to build.</em></Reveal>
          <p className="content-lead">How a project runs. From the first conversation to launch, here’s what you receive at each stage.</p>
        </header>
        <ol className="folio-rows" role="list">
          {steps.map(([name, description], index) => (
            <li key={name}>
              <span className="folio-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><h3>{name}</h3>
              <div><p>{description}</p><p className="folio-deliverable"><span className="eyebrow">You receive</span>{deliverables[index]}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
