export const departments = {
  development: { title: "Development", heading: "Where does a quote request go?", copy: "A customer requests a quote on their phone. The form checks for missing details, passes the request to your team and tells the customer what happens next.", service: "/services/web-design-sydney", x: -5.6, z: -4.3, floor: 6, accent: "#76c6c1", motif: "INTERFACE  /  APPLICATION  /  DATA" },
  automation: { title: "AI automation lab", heading: "From enquiry to follow-up", copy: "In this example, AI drafts a reply and flags missing booking details. Your team checks the dates and price before sending anything. No customer data is shown.", service: "/services/custom-software-business-systems", x: 5.6, z: -4.3, floor: 6, accent: "#e83d65", motif: "ENQUIRY  /  REVIEW  /  FOLLOW-UP" },
  marketing: { title: "SEO and marketing", heading: "Can local customers find you?", copy: "Imagine someone searching for your service in their suburb. This sample dashboard shows how we check whether Google can read the page, what it ranks for and how often people click. The figures are illustrative.", service: "/services/seo-local-visibility", x: -5.6, z: 4.2, floor: 6, accent: "#e9c479", motif: "CRAWL  /  DIAGNOSE  /  MEASURE" },
  creative: { title: "Creative design", heading: "What makes a brand recognisable?", copy: "Look for the gold lettering at reception and the ruby accents in the lounge. The same choices in type, colour and contrast can help customers recognise your business on a phone or a shopfront.", service: "/services/branding-content", x: 5.6, z: 4.2, floor: 6, accent: "#e8698a", motif: "IDENTITY  /  TYPE  /  MOTION" },
  rooftop: { title: "Rooftop terrace", heading: "A view across Sydney Harbour", copy: "This virtual terrace is an imagined view of Sydney. For a project enquiry, head to the consultation lounge. There’s no physical office to visit here.", service: null, x: 0, z: 0, floor: 11.5, accent: "#f2d69c", motif: "AB WEB STUDIO  /  SYDNEY" },
} as const;

export type Department = keyof typeof departments;
export function isDepartment(area: string): area is Department {
  return Object.hasOwn(departments, area);
}

