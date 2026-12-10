"use client";

import Link from "next/link";
import { useId, useState, type CSSProperties } from "react";
import type { BUDGET_OPTIONS, ContactServiceKey } from "../../contact-options";
import { ArrowIcon } from "../../icons";
import { LARGER_PLATFORM_RANGE, pricingGuideRanges } from "../../pricing";

type Budget = (typeof BUDGET_OPTIONS)[number];
type Tier = { label: string; scope: string; price: string; budget?: Budget };
type Kind = { id: string; label: string; service: ContactServiceKey; tiers: readonly Tier[] };

const guide = (row: number) => pricingGuideRanges[row][1];

/**
 * Every figure comes from the published pricing guide (app/pricing.ts), so the estimate can never
 * quote a price the site does not already publish. A budget is only passed to the enquiry form when
 * the whole published range sits inside one of the form's budget bands.
 */
const kinds: readonly Kind[] = [
  {
    id: "website",
    label: "Website",
    service: "web-design",
    tiers: [
      { label: "Starter", scope: "A basic small business website", price: guide(0), budget: "Under $1,000" },
      { label: "Focused", scope: "A custom service website or landing platform", price: guide(1), budget: "$2,000–$4,000" },
      { label: "Larger", scope: "A multi-page site with custom interactions, content management or bookings", price: guide(2), budget: "$4,000–$8,000" },
    ],
  },
  {
    id: "store",
    label: "Online store",
    service: "ecommerce",
    tiers: [
      { label: "Catalogue", scope: "A product catalogue or quote-driven storefront", price: guide(3) },
      { label: "Full store", scope: "Full e-commerce with payments, inventory syncing and custom filtering", price: guide(4) },
    ],
  },
  {
    id: "system",
    label: "Business system",
    service: "custom-software",
    tiers: [
      { label: "Focused tool", scope: "A focused internal tool or custom business system", price: guide(6), budget: "$4,000–$8,000" },
      { label: "Platform", scope: "A larger custom platform", price: LARGER_PLATFORM_RANGE, budget: "$8,000+" },
    ],
  },
];

export function ScopeEstimator() {
  const id = useId();
  const [kindId, setKindId] = useState(kinds[0].id);
  const [step, setStep] = useState(1);
  const kind = kinds.find((item) => item.id === kindId) ?? kinds[0];
  const tierIndex = Math.min(step, kind.tiers.length - 1);
  const tier = kind.tiers[tierIndex];
  const query = new URLSearchParams({ service: kind.service, ...(tier.budget ? { budget: tier.budget } : {}) });

  return (
    <section className="scope-estimator" aria-labelledby={`${id}-title`}>
      <header className="scope-estimator-head">
        <h2 id={`${id}-title`} className="scope-estimator-title">Scope estimator</h2>
        <span className="scope-estimator-tag">Published ranges</span>
      </header>

      <fieldset className="scope-estimator-kinds">
        <legend className="scope-estimator-label">What are you building?</legend>
        <div className="scope-estimator-segments">
          {kinds.map((item) => (
            <label key={item.id} className="scope-estimator-segment">
              <input
                type="radio"
                name={`${id}-kind`}
                value={item.id}
                checked={item.id === kind.id}
                onChange={() => { setKindId(item.id); setStep(Math.min(step, item.tiers.length - 1)); }}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="scope-estimator-range">
        <label className="scope-estimator-label" htmlFor={`${id}-scope`}>Project scope</label>
        <input
          id={`${id}-scope`}
          type="range"
          min={0}
          max={kind.tiers.length - 1}
          step={1}
          value={tierIndex}
          aria-valuetext={`${tier.label}: ${tier.scope}`}
          onChange={(event) => setStep(Number(event.target.value))}
          style={{ "--fill": `${(tierIndex / (kind.tiers.length - 1)) * 100}%` } as CSSProperties}
        />
        <div className="scope-estimator-ticks" aria-hidden="true">
          {kind.tiers.map((item, index) => <span key={item.label} data-active={index === tierIndex || undefined}>{item.label}</span>)}
        </div>
      </div>

      {/* A polite live region rather than <output>, whose implicit status role would compete with the enquiry form's. */}
      <p className="scope-estimator-result" aria-live="polite">
        <span className="scope-estimator-price">{tier.price}</span>
        <span className="scope-estimator-scope">{tier.scope}. Typical published range; your written quote confirms scope and price.</span>
      </p>

      <Link className="scope-estimator-cta" href={`/contact?${query.toString()}`} prefetch={false}>
        Get a written quote <ArrowIcon />
      </Link>
    </section>
  );
}
