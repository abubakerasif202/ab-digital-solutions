import type { DemoSlug } from "../demo/catalog";
import styles from "./experience.module.css";

/**
 * Animated, CSS-only previews of each demo. They are illustrations of the real applications, drawn
 * with the same palettes, so the landing page stays light: no screenshots, no scripts, no media.
 */

function Frame({ kind, title, children }: { kind: "desktop" | "phone"; title: string; children: React.ReactNode }) {
  return (
    <div className={kind === "desktop" ? styles.desktop : styles.phone} role="img" aria-label={title}>
      {kind === "desktop" && <div className={styles.chrome} aria-hidden="true"><i /><i /><i /></div>}
      <div className={styles.screen} aria-hidden="true">{children}</div>
    </div>
  );
}

function EmberArt() {
  return (
    <div className={`${styles.art} ${styles.ember}`}>
      <Frame kind="desktop" title="Ember and Olive ordering site beside the kitchen display">
        <div className={styles.emMenu} data-region="ordering">
          <p className={styles.emKicker}>Wood-fired · Inner West</p>
          <p className={styles.emTitle}>From the <em>fire.</em></p>
          <div className={styles.emPlates}>
            <span /><span /><span />
          </div>
          <div className={styles.emCart}>2 items · $64.00</div>
        </div>
        <div className={styles.emKitchen} data-region="kitchen">
          <p className={styles.emHead}>Kitchen · live</p>
          <div className={styles.emTicket}><b>#1042</b><span>Lamb shoulder, fennel</span><i /></div>
          <div className={styles.emTicket}><b>#1041</b><span>Flatbread, burrata</span><i /></div>
          <div className={`${styles.emTicket} ${styles.emNew}`}><b>#1043</b><span>Charred cabbage</span><i /></div>
        </div>
        <div className={styles.emBars} data-region="analytics">
          {[40, 62, 48, 80, 66, 92, 74].map((height, index) => <span key={index} style={{ height: `${height}%` }} />)}
        </div>
      </Frame>
      <Frame kind="phone" title="Live order tracking on a phone">
        <div className={styles.emPhone} data-region="tracking">
          <p>Order #1043</p>
          <strong>Cooking</strong>
          <div className={styles.emTrack}><span /></div>
        </div>
      </Frame>
    </div>
  );
}

function AurelArt() {
  return (
    <div className={`${styles.art} ${styles.aurel}`}>
      <Frame kind="desktop" title="AUREL property listings beside the agent pipeline">
        <div className={styles.auHero} data-region="listings">
          <svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <defs>
              <linearGradient id="au-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2f45" /><stop offset="1" stopColor="#d9b98d" /></linearGradient>
            </defs>
            <rect width="200" height="110" fill="url(#au-sky)" />
            <rect x="30" y="52" width="110" height="46" fill="#14141a" />
            <rect x="46" y="38" width="70" height="20" fill="#1c1c24" />
            <rect x="38" y="62" width="34" height="26" fill="#f0c98a" opacity=".85" />
            <rect x="82" y="62" width="48" height="26" fill="#f6dfb0" opacity=".6" />
            <rect x="0" y="98" width="200" height="12" fill="#0d0d12" />
          </svg>
          <p className={styles.auCaption}>Mosman · <b>$4,250,000</b></p>
        </div>
        <div className={styles.auBook} data-region="inspection">
          <p>Inspect</p>
          <div>{["Sat 10:00", "Sat 10:30", "Sun 11:00"].map((slot) => <span key={slot}>{slot}</span>)}</div>
        </div>
        <div className={styles.auPipe} data-region="pipeline">
          <div><i /><i /></div>
          <div><i /></div>
          <div><i className={styles.auMover} /></div>
        </div>
      </Frame>
      <Frame kind="phone" title="AUREL inspection booked on a phone">
        <div className={styles.auPhone} data-region="inspection">
          <p>Inspection booked</p>
          <strong>Sat 10:30</strong>
          <span>14 Bay Road, Mosman</span>
        </div>
      </Frame>
    </div>
  );
}

function VantaArt() {
  return (
    <div className={`${styles.art} ${styles.vanta}`}>
      <Frame kind="desktop" title="VANTA storefront beside the business dashboard">
        <div className={styles.vaStage} data-region="storefront">
          <p className={styles.vaWord}>VANTA</p>
          <div className={styles.vaObject}><span /></div>
          <p className={styles.vaPrice}>Meridian Speaker · $489</p>
        </div>
        <div className={styles.vaStock} data-region="inventory">
          <p>Stock</p>
          {[78, 34, 12].map((level, index) => <i key={index} style={{ width: `${level}%` }} data-low={level < 20} />)}
        </div>
        <div className={styles.vaChart} data-region="analytics">
          <svg viewBox="0 0 120 50" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 40 L15 34 L30 38 L45 24 L60 28 L75 14 L90 18 L105 6 L120 10" />
          </svg>
          <p>Revenue <b>+18%</b></p>
        </div>
      </Frame>
      <Frame kind="phone" title="VANTA order confirmation on a phone">
        <div className={styles.vaPhone} data-region="storefront">
          <div className={styles.vaObject}><span /></div>
          <strong>Order placed</strong>
        </div>
      </Frame>
    </div>
  );
}

export function ShowcaseArt({ slug }: { slug: DemoSlug }) {
  if (slug === "ember-olive") return <EmberArt />;
  if (slug === "aurel") return <AurelArt />;
  return <VantaArt />;
}
