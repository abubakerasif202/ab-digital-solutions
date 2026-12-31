import { currentSydneyYear } from "./current-year";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "./icons";
import { SiteHeader } from "./site-chrome";
import { SiteFooter } from "./site-footer";

// Without this the 404 inherits the homepage title, so the tab and any shared link claim to be the home page.
export const metadata: Metadata = {
  title: "Page not found",
  description: "This page could not be found. Head back to AB Web Studio's home page, case studies or services.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="not-found band-alt" id="main-content">
        <div className="container not-found-grid">
          <div className="not-found-content">
            <p className="eyebrow folio-chapter">404 / Page not found</p>
            <h1>This page is <em>off the map.</em></h1>
            <p className="content-lead">The address may have changed. You can still find the studio, our work and our services below.</p>
            <div className="not-found-actions">
              <Link className="button button-primary" href="/">Return home <ArrowIcon /></Link>
              <Link className="button button-ghost" href="/contact#project-enquiry">Start a project</Link>
            </div>
            <nav className="not-found-nav" aria-label="Popular pages">
              <Link className="text-link" href="/work">Case studies</Link>
              <Link className="text-link" href="/services/web-design-sydney">Web design</Link>
              <Link className="text-link" href="/services/seo-local-visibility">SEO</Link>
              <Link className="text-link" href="/about">About the studio</Link>
            </nav>
          </div>
          <span className="not-found-numeral" aria-hidden="true">404</span>
        </div>
      </main>
      <SiteFooter currentYear={currentSydneyYear()} home />
    </>
  );
}
