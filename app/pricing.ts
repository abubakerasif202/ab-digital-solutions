/**
 * The one approved promotional price: a basic small business website. Other published ranges stay with the
 * service copy that explains them; see docs/commercial-pricing-review.md before changing any figure.
 */
export const STARTER_PRICE = "$500 AUD";

/** Published range for larger custom platforms, shown in the guide note and the homepage estimator. */
export const LARGER_PLATFORM_RANGE = "$8,000 to $18,000+";

/** Published guide ranges; confirm with the owner before changing the figures. */
export const pricingGuideRanges = [
  ["Basic small business websites", `From ${STARTER_PRICE}`, "Tell us what you need. A fixed-price written proposal confirms the scope and cost before work begins."],
  ["Focused custom service websites and landing platforms", "$2,000 to $4,000", ""],
  ["Larger multi-page websites", "$4,000 to $8,000+", "With custom interactions, content management or booking flows."],
  ["Product catalogues and quote-driven storefronts", "$3,500 to $6,000", ""],
  ["Full e-commerce platforms", "$6,000 to $12,000+", "With payments, inventory syncing and custom filtering."],
  ["Technical SEO audits and on-page implementation", "$1,500 to $3,500", ""],
  ["Focused internal tools and custom business systems", "$4,000 to $8,000", `Larger platforms: ${LARGER_PLATFORM_RANGE}.`],
] as const;
