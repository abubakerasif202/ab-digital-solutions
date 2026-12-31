import Link from "next/link";
import { STARTER_PRICE } from "../pricing";
import { SectionEyebrow } from "./SectionEyebrow";

export const homeFaqs = [
  {
    question: "How much does a website cost in Australia?",
    answer: `Basic small business websites start from ${STARTER_PRICE}, with the scope agreed in writing before work begins. Focused custom service websites typically range from $2,000 to $4,000, larger multi-page websites from $4,000 to $8,000+, quote-driven catalogues and online stores from $3,500, and custom business software from $4,000+.`,
  },
  {
    question: "Do I work directly with the developer?",
    answer: "Yes. You deal directly with Abubakar Asif, the founder and lead developer, from your first enquiry through design, build, testing and launch — with no account managers or offshore hand-offs.",
  },
  {
    question: "How long does it take to launch a new website?",
    answer: "Most standard business websites move from initial discovery to live launch in 2 to 4 weeks, depending on content readiness and custom functionality. Larger e-commerce stores and custom software systems are delivered in clear milestones.",
  },
  {
    question: "Will my website work on mobile and show up on Google?",
    answer: "Every website is built mobile-first with clean semantic HTML, compressed images, strong performance targets and foundational LocalBusiness structured data. No one can guarantee rankings, but this gives your business a solid starting point for local search.",
  },
  {
    question: "Can you redesign my existing website or maintain it after launch?",
    answer: "Yes. For redesigns, I review which pages, links and search equity should be kept before rebuilding. After launch, you can book ongoing website care or focused support blocks for updates, technical checks and performance fixes.",
  },
  {
    question: "Are there ongoing monthly fees?",
    answer: "You will typically pay your domain registrar and hosting provider directly, plus any paid third-party tools you choose to connect. Ongoing website maintenance is optional and quoted based on how often your site changes.",
  },
] as const;

export function HomeFaqSection() {
  return (
    <section id="faq" data-scene="faq" className="home-faq band-white folio-section" aria-labelledby="faq-heading">
      <div className="container home-faq-grid">
        <header className="folio-heading home-faq-head">
          <SectionEyebrow section="faq" />
          <h2 id="faq-heading" data-animate="heading">Frequently asked <em>questions.</em></h2>
          <p className="content-lead">
            Straight answers about pricing, timelines, ownership and working together.
          </p>
          <p className="home-faq-more">
            Have another question? <Link href="#project-enquiry">Ask in a free quote</Link> or read the{" "}
            <Link href="/guides/website-cost-australia" prefetch={false}>website cost guide</Link>.
          </p>
        </header>

        <div className="home-faq-list">
          {homeFaqs.map(({ question, answer }) => (
            <details key={question}>
              <summary>
                <span>{question}</span>
                <span className="faq-mark" aria-hidden="true">+</span>
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
