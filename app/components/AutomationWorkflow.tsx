import Link from "next/link";
import { ArrowIcon } from "../icons";
import { AUTOMATION_SERVICE_SLUG, automationWorkflow, findService, serviceContactHref } from "../services/service-data";
import "./AutomationWorkflow.css";

interface AutomationWorkflowProps {
  headingId: string;
  /** Heading level, so the block nests under its page section. */
  headingAs?: "h2" | "h3";
  /** Adds a link to the service page (used on the Services hub). */
  showServiceLink?: boolean;
}

/**
 * The labelled example workflow for AI Automation & Business Systems: what starts it, what is
 * automated and where a person reviews the result. Shared by /services and the service page.
 */
export function AutomationWorkflow({ headingId, headingAs: Heading = "h2", showServiceLink = false }: AutomationWorkflowProps) {
  const service = findService(AUTOMATION_SERVICE_SLUG);
  if (!service) throw new Error(`AutomationWorkflow: unknown service "${AUTOMATION_SERVICE_SLUG}"`);
  return (
    <div className="automation-workflow">
      <div className="automation-workflow-head">
        <p className="automation-workflow-label">{automationWorkflow.label}</p>
        <Heading id={headingId}>{automationWorkflow.title}</Heading>
      </div>
      <ol className="automation-workflow-steps">
        {automationWorkflow.steps.map((step) => (
          <li key={step.stage} data-stage={step.stage.toLowerCase()}>
            <span className="automation-workflow-stage">{step.stage}</span>
            <strong>{step.title}</strong>
            <p>{step.copy}</p>
          </li>
        ))}
      </ol>
      <p className="automation-workflow-note">{automationWorkflow.note}</p>
      <div className="automation-workflow-actions">
        <Link className="button button-primary" href={serviceContactHref(service)}>Enquire about AI automation <ArrowIcon /></Link>
        {showServiceLink && (
          <Link className="text-link" href={`/services/${service.slug}`}>Explore {service.title} <ArrowIcon /></Link>
        )}
      </div>
    </div>
  );
}
