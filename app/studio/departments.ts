export const departments = {
  development: { title: "Development", heading: "From interface to infrastructure.", copy: "An illustrative engineering bench: plan an interface, connect it to application logic and check how it behaves across screens.", service: "/services/web-design-sydney", x: -5.6, z: -4.3, floor: 6, accent: "#76c6c1", motif: "INTERFACE  /  APPLICATION  /  DATA" },
  automation: { title: "AI automation lab", heading: "Design a workflow that follows through.", copy: "Illustrative workflow: qualify an enquiry, confirm booking details, prepare an invoice and route communication for review. No customer data is shown.", service: "/services/custom-software-business-systems", x: 5.6, z: -4.3, floor: 6, accent: "#e83d65", motif: "ENQUIRY  /  REVIEW  /  FOLLOW-UP" },
  marketing: { title: "SEO and marketing", heading: "Make the right pages easier to find.", copy: "The sample dashboard illustrates an audit sequence: check crawlability, review page relevance and monitor search visibility. It does not represent client results.", service: "/services/seo-local-visibility", x: -5.6, z: 4.2, floor: 6, accent: "#e9c479", motif: "CRAWL  /  DIAGNOSE  /  MEASURE" },
  creative: { title: "Creative design", heading: "Build a recognizable visual system.", copy: "Explore an original material and colour study for the studio: obsidian, ruby, gold and warm ivory.", service: "/services/branding-content", x: 5.6, z: 4.2, floor: 6, accent: "#e8698a", motif: "IDENTITY  /  TYPE  /  MOTION" },
  rooftop: { title: "Rooftop terrace", heading: "A final look across the harbour.", copy: "This is a fictional Sydney studio, not a physical office address. Start an enquiry here or return to reception.", service: null, x: 0, z: 0, floor: 11.5, accent: "#f2d69c", motif: "AB WEB STUDIO  /  SYDNEY" },
} as const;

export type Department = keyof typeof departments;
export function isDepartment(area: string): area is Department {
  return Object.hasOwn(departments, area);
}

