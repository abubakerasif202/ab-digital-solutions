"use client";

import { useEffect, useRef } from "react";
import { aud } from "./format";
import { useReducedMotion } from "./hooks";

/** Keep the final amount available to assistive technology throughout the entrance. */
export function Amount({ value }: { value: number }) {
  const output = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const node = output.current;
    if (!node) return;
    node.textContent = aud(value);
    if (reduced || !value) return;
    const start = performance.now();
    let frame: number;
    function tick(now: number) {
      if (!node) return;
      const t = Math.min(1, Math.max(0, (now - start) / 420));
      node.textContent = aud(value * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced, value]);

  return (
    <span role="img" aria-label={aud(value)}>
      <span aria-hidden="true" ref={output}>{aud(value)}</span>
    </span>
  );
}
