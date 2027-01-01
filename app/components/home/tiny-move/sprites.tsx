// Original miniature illustrations. Each sprite's origin sits on the ground (the berry's at its centre).

export function Berry() {
  return (
    <>
      <circle r="11" fill="#39477d" />
      <circle r="11" fill="none" stroke="#1d2547" strokeWidth="1.2" />
      <ellipse cx="-3.6" cy="-4" rx="4" ry="2.8" fill="#8e9bd0" opacity=".85" transform="rotate(-35 -3.6 -4)" />
      <path d="M1-10.5l2.2 3.2 3.6-1-1.8 3.4 2.4 2.4-3.8-.2-1 3-1.8-3.4-3.4.4 2.4-2.8Z" fill="#1d2547" opacity=".8" />
    </>
  );
}

function Wheel({ cx }: { cx: number }) {
  return (
    <g transform={`translate(${cx} -14)`}>
      <circle r="14" fill="#191918" />
      <circle r="7.5" fill="#c9c6bf" />
      <g data-part="spokes"><path d="M-7 0H7M0-7V7" stroke="#595650" strokeWidth="2" /></g>
      <circle r="2.4" fill="#191918" />
    </g>
  );
}

/** 150 units long, facing right; the tail lift hangs off the rear at x = 0. */
export function Truck() {
  return (
    <>
      <ellipse cx="74" cy="0" rx="82" ry="5" fill="#000" opacity=".3" />
      <g data-part="truck-body">
        <g data-part="truck-lift">
          <rect x="-28" y="-33" width="30" height="5" rx="1" fill="#8a877f" />
          <path d="M2-52V-30" stroke="#6b6862" strokeWidth="2.5" />
        </g>
        <rect x="2" y="-86" width="96" height="62" rx="3" fill="#fbfaf7" stroke="#c9c6bf" />
        <path d="M86-86 98-86 98-42 68-24 56-24Z" fill="#b3161f" opacity=".92" />
        <text x="40" y="-52" textAnchor="middle" fontSize="23" fontWeight="800" fill="#141413" fontFamily="var(--font-sans), Arial, sans-serif">MRK</text>
        <text x="40" y="-39" textAnchor="middle" fontSize="9" fontWeight="700" letterSpacing="1.5" fill="#b3161f" fontFamily="var(--font-sans), Arial, sans-serif">REMOVALS</text>
        <path d="M100-70h25c7 0 10 3 14 10l8 14c2 3 3 6 3 10v12h-50Z" fill="#f1eee9" stroke="#b9b5ad" />
        <path d="M108-64h17c4 0 6 2 8 6l7 12h-32Z" fill="#33424f" />
        <circle cx="120" cy="-52" r="4.5" fill="#c98f6b" />
        <path d="M115-46h11v4h-11Z" fill="#2e4a6b" />
        <rect x="0" y="-27" width="150" height="7" rx="2" fill="#3a3935" />
        <rect x="143" y="-38" width="6" height="7" rx="2" fill="#efd5a1" />
        <g data-part="truck-lights" data-on="false" className="tiny-move-reverse">
          <circle cx="6" cy="-27" r="3.4" fill="#ffae1f" />
          <circle cx="6" cy="-83" r="3" fill="#ffae1f" />
        </g>
      </g>
      <Wheel cx={28} />
      <Wheel cx={122} />
    </>
  );
}

export function Tyre() {
  return (
    <>
      <ellipse cx="0" cy="0" rx="25" ry="4" fill="#000" opacity=".35" />
      <g transform="translate(0 -23)">
        <g data-part="tyre-spin">
          <circle r="23" fill="#17171a" />
          <circle r="20" fill="none" stroke="#3b3b40" strokeWidth="4" strokeDasharray="4 4" />
          <circle r="11" fill="#c9c6bf" />
          <path d="M-11 0H11M0-11V11M-8-8 8 8M-8 8 8-8" stroke="#77746d" strokeWidth="1.6" />
          <circle r="3.5" fill="#17171a" />
        </g>
      </g>
    </>
  );
}

export function Punnet() {
  return (
    <>
      <ellipse cx="0" cy="0" rx="25" ry="4" fill="#000" opacity=".3" />
      <path d="M-23-22H23L18 0H-18Z" fill="#d8bd8b" stroke="#8d7145" strokeWidth="1.5" />
      <path d="M-20-15H20M-19-8H19M-9-22-7 0M9-22 7 0" stroke="#8d7145" strokeWidth="1" opacity=".7" />
    </>
  );
}

const panels = [
  ["One blueberry leaves the Fresh Stop website.", "berry"],
  ["A tiny MRK truck collects it. One berry. Full service.", "truck"],
  ["A spare tyre helps it into a punnet. Delivered.", "delivered"],
] as const;

/** Still version of the story for reduced or paused motion. */
export function Comic() {
  return (
    <ol className="tiny-move-comic" role="list">
      {panels.map(([text, kind]) => (
        <li key={kind}>
          <svg viewBox="0 0 200 110" aria-hidden="true" focusable="false">
            <path d="M0 96H200" stroke="#c9c6bf" />
            {kind === "berry" && <><rect x="40" y="18" width="38" height="76" rx="7" fill="#14351f" /><g transform="translate(120 85)"><Berry /></g></>}
            {kind === "truck" && <><g transform="translate(42 96) scale(.8)"><Truck /></g><g transform="translate(22 70) scale(.8)"><Berry /></g></>}
            {kind === "delivered" && <><g transform="translate(86 96)"><Punnet /></g><g transform="translate(86 70)"><Berry /></g><g transform="translate(140 96)"><Tyre /></g></>}
          </svg>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}
