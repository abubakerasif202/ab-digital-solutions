import { mulberry } from "../art/shared";
import css from "./property.module.css";

const POINTS = ["Village cafes and bakeries", "Ferry or light-rail stop", "Public and private schools", "Parkland and water access", "Everyday shopping"];
const MINUTES = [4, 7, 9, 5, 6];

/** Hand-drawn, illustrative locality diagram. Not to scale and not a real map. */
export function Locality({ suburb, seed }: { suburb: string; seed: number }) {
  const rand = mulberry(seed * 7 + suburb.length);
  const pins = POINTS.map((label, i) => ({ label, minutes: MINUTES[i] + Math.floor(rand() * 3), x: 80 + ((i * 97 + rand() * 60) % 400), y: 40 + ((i * 53 + rand() * 40) % 150) }));
  return (
    <section className={css.locality} aria-labelledby="loc-title">
      <h2 id="loc-title" className={css.h2}>
        The <em>{suburb}</em> neighbourhood
      </h2>
      <div className={css.locGrid}>
        <svg viewBox="0 0 560 240" role="img" aria-label={`Illustrative sketch of ${suburb} showing the home, water to the north and five nearby amenities.`} className={css.locMap}>
          <rect width="560" height="240" fill="#e3dccb" />
          <path d="M0 0 H560 V52 Q420 82 300 50 T0 66Z" fill="#a9c4d0" />
          <path d="M0 150 Q150 120 260 160 T560 140" stroke="#fff" strokeWidth="10" fill="none" opacity="0.7" />
          <path d="M120 60 Q150 150 120 240 M360 70 Q330 150 380 240 M0 200 H560" stroke="#fff" strokeWidth="6" fill="none" opacity="0.6" />
          <rect x="400" y="150" width="120" height="70" rx="6" fill="#b6c7a5" />
          {pins.map((p, i) => (
            <g key={p.label}>
              <circle cx={p.x} cy={p.y + 40} r="11" fill="#16161A" />
              <text x={p.x} y={p.y + 44} fontSize="12" fill="#F5F1E8" textAnchor="middle">
                {i + 1}
              </text>
            </g>
          ))}
          <g transform="translate(280 130)">
            <circle r="20" fill="#A98C58" opacity="0.3" />
            <path d="M-11 4 L0 -8 L11 4 V12 H-11Z" fill="#16161A" />
          </g>
        </svg>
        <ol className={css.locList}>
          {pins.map((p) => (
            <li key={p.label}>
              <span>{p.label}</span>
              <strong>{p.minutes} min walk</strong>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
