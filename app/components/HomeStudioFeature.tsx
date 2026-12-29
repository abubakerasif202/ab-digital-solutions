import Image from "next/image";
import Link from "next/link";
import { ArrowIcon } from "../icons";
import { SectionEyebrow } from "./SectionEyebrow";

// Kept local so this marketing entry never imports the studio's scene graph.
const rooms = [
  "Reception",
  "Portfolio gallery",
  "Services atelier",
  "Development",
  "AI automation lab",
  "SEO and marketing",
  "Creative design",
  "Rooftop terrace",
  "Consultation lounge",
] as const;

export function HomeStudioFeature() {
  return (
    <section className="home-studio band-dark folio-section" id="virtual-studio" data-scene="studio" aria-labelledby="home-studio-heading">
      <div className="container home-studio-grid">
        <div className="home-studio-copy folio-heading">
          <SectionEyebrow section="virtual-studio" />
          <h2 id="home-studio-heading" data-animate="heading">Try live demos or explore the <em>Virtual Studio.</em></h2>
          <p className="content-lead">
            Want to test how my builds behave before enquiring? Try working demos of a restaurant system, real estate CRM and online store — or walk through my real-time 3D Virtual Studio.
          </p>
          <div className="home-studio-actions">
            <Link className="button button-primary" href="/experience" prefetch={false}>
              Try interactive demos <ArrowIcon direction="right" />
            </Link>
            <Link className="button button-ghost" href="/studio" prefetch={false}>
              Enter the Virtual Studio <ArrowIcon />
            </Link>
            <Link className="text-link" href="/studio#studio-content" prefetch={false}>
              Explore studio without 3D <ArrowIcon direction="right" />
            </Link>
          </div>
          <details className="home-studio-directory">
            <summary>
              Virtual Studio room directory ({rooms.length} spaces)
              <span aria-hidden="true">+</span>
            </summary>
            <ol role="list" aria-label="Rooms in the virtual studio">
              {rooms.map((room, index) => (
                <li key={room}>
                  <span className="folio-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  {room}
                </li>
              ))}
            </ol>
          </details>
        </div>
        <div className="home-studio-art">
          <figure>
            <Link href="/studio" prefetch={false} tabIndex={-1} aria-hidden="true">
              <Image
                src="/studio/studio-home-still.jpg"
                width={1440}
                height={900}
                sizes="(max-width: 860px) 92vw, 52vw"
                loading="lazy"
                alt=""
              />
            </Link>
            <figcaption>
              <span>The Virtual Studio</span>
              <span>Interactive 3D tour · optional</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
