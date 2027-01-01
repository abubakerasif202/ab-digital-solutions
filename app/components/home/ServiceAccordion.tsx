import Link from "next/link";
import { CalendarDays, ChartNoAxesColumn, Layers, Monitor, ShoppingCart } from "lucide-react";
import { ArrowIcon } from "../../icons";

const groups = [
  {
    id: "websites",
    title: "Custom websites",
    icon: Monitor,
    summary: "Help customers find your services and request a quote.",
    forWho: "Trades, builders, removalists, local service businesses and anyone outgrowing a template.",
    detail: "Mobile-first design, messaging and Next.js engineering built directly with your developer around your customer journey.",
    links: [
      ["/services/small-business-website-design", "Small business websites"],
      ["/services/web-design-for-tradies", "Websites for tradies"],
      ["/services/web-design-sydney", "Web design Sydney"],
      ["/services/branding-content", "Branding & content"],
    ],
  },
  {
    id: "stores",
    title: "Online stores",
    icon: ShoppingCart,
    summary: "Sell or take quote enquiries from a searchable catalogue.",
    forWho: "Wholesalers, retailers and suppliers selling products or taking trade orders.",
    detail: "Fast searchable product catalogues, cart-based quote enquiries and online checkout built for mobile buyers.",
    links: [["/services/ecommerce-website-development", "E-commerce development"]],
  },
  {
    id: "bookings",
    title: "Booking systems",
    icon: CalendarDays,
    summary: "Let customers compare, choose and book the right option.",
    forWho: "Trailer hire, rentals, transport and appointment-based businesses.",
    detail: "Side-by-side fleet comparisons, clear pricing tables and direct booking or quote workflows tailored to each job.",
    links: [["/contact?service=web-design-sydney#project-enquiry", "Discuss a booking flow"]],
  },
  {
    id: "software",
    title: "Business software",
    icon: Layers,
    summary: "Replace spreadsheets and manual admin with one tool.",
    forWho: "Teams juggling spreadsheets, quotes, stock control and manual admin.",
    detail: "Role-protected dashboards, inventory systems and workflow automation with a person reviewing key approvals.",
    links: [["/services/custom-software-business-systems", "AI automation & systems"]],
  },
  {
    id: "care",
    title: "SEO & website care",
    icon: ChartNoAxesColumn,
    summary: "Improve local visibility and keep the site in good order.",
    forWho: "Businesses wanting more local search visibility, or dependable care for an existing site.",
    detail: "Technical SEO, local suburb relevance, structured data, campaign pages, content updates, fixes and performance work after launch.",
    links: [
      ["/services/seo-local-visibility", "SEO & local visibility"],
      ["/services/digital-marketing", "Digital marketing"],
      ["/services/website-maintenance", "Website maintenance"],
    ],
  },
] as const;

/** One-second vector demonstrations. Their resting markup is the finished state; CSS plays on open. */
function Demo({ id }: { id: (typeof groups)[number]["id"] }) {
  return (
    <svg className={`service-demo service-demo--${id}`} viewBox="0 0 160 100" aria-hidden="true" focusable="false">
      {id === "websites" && (
        <g>
          <rect className="demo-screen" x="20" y="14" width="120" height="72" rx="6" />
          <rect className="demo-block demo-a" x="30" y="24" width="100" height="10" />
          <rect className="demo-block demo-b" x="30" y="40" width="48" height="36" />
          <rect className="demo-block demo-c" x="84" y="40" width="46" height="16" />
          <rect className="demo-block demo-d" x="84" y="60" width="46" height="16" />
        </g>
      )}
      {id === "stores" && (
        <g>
          <g className="demo-basket">
            <path d="M48 52H112L103 86H57Z" />
            <path d="M62 52 74 34M98 52 86 34" />
          </g>
          <g className="demo-berry">
            <path d="M70 42c0-8 20-8 20 0 0 7-7 15-10 17-3-2-10-10-10-17Z" fill="#c8323a" />
            <path d="M74 37l6 4 6-4-6 1Z" fill="#3f7a34" stroke="#3f7a34" />
          </g>
        </g>
      )}
      {id === "bookings" && (
        <g>
          <path d="M22 18H138V88H22ZM22 34H138M80 34V88" />
          <rect className="demo-slot demo-slot-a" x="30" y="44" width="42" height="34" rx="3" />
          <rect className="demo-slot demo-slot-b" x="88" y="44" width="42" height="34" rx="3" />
        </g>
      )}
      {id === "software" && (
        <g>
          {[62, 46, 30].map((y, index) => (
            <g key={y} className={`demo-invoice demo-invoice-${index}`}>
              <rect x="44" y={y} width="72" height="24" rx="3" />
              <path d={`M52 ${y + 9}H92M52 ${y + 16}H78`} />
            </g>
          ))}
        </g>
      )}
      {id === "care" && (
        <g>
          {[0, 1, 2, 3].flatMap((col) => [0, 1, 2].map((row) =>
            col === 2 && row === 1 ? null : <rect key={`${col}-${row}`} className="demo-pixel" x={46 + col * 18} y={24 + row * 18} width="14" height="14" />,
          ))}
          <rect className="demo-loose" x="82" y="42" width="14" height="14" />
          <g className="demo-lens"><circle cx="89" cy="49" r="20" /><path d="m104 64 18 18" /></g>
        </g>
      )}
    </svg>
  );
}

export function ServiceAccordion() {
  return (
    <ul className="service-accordion" role="list">
      {groups.map((group, index) => (
        <li key={group.id}>
          {/* Outside the summary: a summary is a button, and buttons flatten headings for screen readers. */}
          <h3 className="sr-only">{group.title}</h3>
          <details name="home-services" open={index === 0}>
            <summary>
              <group.icon size={20} strokeWidth={1.6} aria-hidden="true" />
              <span className="service-title">{group.title}</span>
              <span className="service-mark" aria-hidden="true" />
            </summary>
            <div className="service-panel">
              <div>
                <p className="service-summary">{group.summary}</p>
                <p>For: {group.forWho}</p>
                <p>{group.detail}</p>
                <div className="service-need-links">
                  {group.links.map(([href, label]) => (
                    <Link key={label} href={href} prefetch={false}>{label} <ArrowIcon direction="right" /></Link>
                  ))}
                </div>
              </div>
              <Demo id={group.id} />
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
