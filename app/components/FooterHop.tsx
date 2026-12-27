"use client";

import { useState } from "react";

const silhouette = "M1 45Q15 41 24 30Q28 24 36 25L45 14L43 3L49 10L52 1L53 11L62 16L60 19L52 18L47 26L54 29L53 35L50 31L43 30L37 36L31 45L45 50L44 53L24 49L29 38Q16 46 1 45Z";

export function FooterHop() {
  const [run, setRun] = useState(0);
  return (
    <div className="footer-hop">
      <button type="button" aria-label="Make the kangaroo hop" title="Make the kangaroo hop" onClick={() => setRun(n => n + 1)}>
        <svg width="32" height="28" viewBox="0 0 64 56" fill="currentColor" aria-hidden="true">
          <path d={silhouette} />
        </svg>
      </button>
      {run > 0 && (
        <span key={run} className="hop-track" aria-hidden="true">
          <svg width="40" height="36" viewBox="0 0 64 56" fill="currentColor">
            <path d={silhouette} />
          </svg>
        </span>
      )}
    </div>
  );
}
