import "./styles/harbour-footer.css";
import Link from "next/link";
import { ABBrandImage } from "./components/brand/ABBrandImage";
import { MotionPauseButton } from "./components/motion/SceneMotionController";
import { ArrowIcon } from "./icons";
import { allLandingPages, landingPath } from "./services/landing-data";
import { servicePages } from "./services/service-data";
import { siteConfig, socialProfiles } from "./site-config";

const studioLinks = [
  ["/work", "Work"], ["/experience", "Interactive Demos"], ["/services", "Services"], ["/studio", "Virtual Studio"],
  ["/guides", "Guides"], ["/#process", "Process"], ["/about", "About"], ["/contact", "Contact"],
] as const;
const whatsappHref = `https://wa.me/${siteConfig.phoneInternational.replace("+", "")}`;

export function SiteFooter({ currentYear, home = false }: { currentYear: number; home?: boolean }) {
  return (
    <footer className="site-footer folio-grain">
      <div className="harbour-signature" aria-hidden="true">
        <svg viewBox="0 0 1200 100" preserveAspectRatio="none">
          <path d="M0 98 Q600 -94 1200 98" fill="none" stroke="currentColor" />
        </svg>
        <span>AB</span> <span>Web</span> <span>Studio</span>
      </div>
      {!home && <div className="container footer-invitation">
        <div><p className="eyebrow folio-chapter">A conversation</p><h2>Have something <em>in mind?</em></h2></div>
        <Link className="button button-primary" href="/contact#project-enquiry" prefetch={false}>Start a project <ArrowIcon /></Link>
      </div>}
      <div className="container studio-footer-main">
        <div className="studio-footer-brand">
          <Link className="brand" href="/" aria-label="AB Web Studio home" prefetch={false}><ABBrandImage decorative /></Link>
          <p>Independent web design and development. Sydney, Australia.</p>
        </div>
        <nav className="studio-footer-col" aria-label="Footer studio navigation">
          <h2>Explore</h2>
          <ul role="list">{studioLinks.map(([href, label]) => <li key={href}><Link href={href} prefetch={false}>{label}</Link></li>)}</ul>
        </nav>
        <nav className="studio-footer-col" aria-label="Footer services">
          <h2>Services</h2>
          <ul role="list">
            {servicePages.map((service) => <li key={service.slug}><Link href={`/services/${service.slug}`} prefetch={false}>{service.title}</Link></li>)}
            {allLandingPages.map((page) => <li key={page.slug}><Link href={landingPath(page)} prefetch={false}>{page.title}</Link></li>)}
          </ul>
        </nav>
        <div className="studio-footer-col">
          <h2>Contact</h2>
          <ul role="list">
            <li><a className="studio-footer-strong" href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a></li>
            <li><a href={`tel:${siteConfig.phoneInternational}`}>{siteConfig.phoneDisplay}</a></li>
            <li><a href={whatsappHref} target="_blank" rel="noopener noreferrer">WhatsApp <ArrowIcon /><span className="sr-only"> (opens in a new tab)</span></a></li>
            <li><a href={siteConfig.googleBusinessProfile.shareUrl} target="_blank" rel="noopener noreferrer">Google Business Profile <ArrowIcon /><span className="sr-only"> (opens in a new tab)</span></a></li>
          </ul>
          <ul className="studio-footer-profiles" aria-label="AB Web Studio profiles" role="list">
            {socialProfiles.map(([label, href]) => <li key={label}><a href={href} target="_blank" rel="noopener noreferrer">{label}<span className="sr-only"> (opens in a new tab)</span></a></li>)}
          </ul>
        </div>
      </div>
      <div className="container studio-footer-legal">
        <p>© {currentYear} AB Web Studio · ABN {siteConfig.abn}</p>
        <p>Designed and built by Abubakar Asif.</p>
        <p className="studio-footer-legal-links"><MotionPauseButton /><Link href="/privacy" prefetch={false}>Privacy</Link><Link href="/terms" prefetch={false}>Terms</Link><a href="#top">Back to top <ArrowIcon direction="up" /></a></p>
      </div>
    </footer>
  );
}
