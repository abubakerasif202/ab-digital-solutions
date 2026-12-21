import Image from "next/image";
import Link from "next/link";
import { ArrowIcon } from "../icons";
import { SectionEyebrow } from "./SectionEyebrow";
import { Reveal } from "./motion/Reveal";

// Kept local so this marketing entry never imports the studio's scene graph.
const rooms = ["Reception", "Portfolio gallery", "Services atelier", "Development", "AI automation lab", "SEO and marketing", "Creative design", "Rooftop terrace", "Consultation lounge"] as const;

export function HomeStudioFeature() {
  return (
    <section className="home-studio folio-section folio-grain" id="virtual-studio" aria-labelledby="home-studio-heading">
      <div className="container folio-grid home-studio-grid">
        <div className="home-studio-copy folio-heading">
          <SectionEyebrow section="virtual-studio" />
          <Reveal as="h2" id="home-studio-heading">Step <em>inside.</em></Reveal>
          <p className="content-lead">Walk through our Virtual Studio in real time. Explore {rooms.length} spaces, find the work on the walls, and meet a few Sydney locals.</p>
          <div className="home-studio-actions">
            <Link className="button button-ghost" href="/studio" prefetch={false}>Enter the Virtual Studio <ArrowIcon /></Link>
            <Link className="text-link" href="/studio#studio-content" prefetch={false}>Explore without 3D <ArrowIcon /></Link>
            <Link className="text-link" href="/experience" prefetch={false}>Try live interactive demos <ArrowIcon /></Link>
          </div>
          <details className="home-studio-directory">
            <summary>Room directory <span aria-hidden="true">+</span></summary>
            <ol role="list" aria-label="Rooms in the virtual studio">
              {rooms.map((room, index) => <li key={room}><span className="folio-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>{room}</li>)}
            </ol>
          </details>
        </div>
        <Reveal className="home-studio-art">
          <figure>
            <Link href="/studio" prefetch={false} tabIndex={-1} aria-hidden="true">
              <Image src="/studio/studio-home-still.jpg" width={1440} height={900} sizes="(max-width: 860px) 90vw, 56vw" loading="lazy" alt="" />
            </Link>
            <figcaption><span className="eyebrow">The Virtual Studio</span><span>View from the gallery</span></figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
