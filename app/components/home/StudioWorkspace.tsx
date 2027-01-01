"use client";

import { useState } from "react";
import { Lamp } from "lucide-react";

/** An original, layered illustration of a desk: daylight or after hours, with a developer's duck. */
export function StudioWorkspace() {
  const [night, setNight] = useState(false);
  const [nodded, setNodded] = useState(false);
  return (
    <div className="workspace" data-night={night || undefined}>
      <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <rect className="ws-wall" width="640" height="400" />
        <path className="ws-seams" d="M0 130H420M0 262H420M140 0V262M290 130V400" />
        <rect className="ws-window" x="438" y="0" width="202" height="320" />
        <path className="ws-mullions" d="M440 0V320M538 0V320M440 318H640" />
        <g className="ws-tree">
          <path d="M556 330C552 260 566 220 548 160M558 250c16-26 28-34 46-38M551 204c-18-24-30-30-48-32" />
          {[[540, 140], [566, 128], [596, 206], [614, 190], [502, 164], [484, 180], [560, 164], [524, 122], [590, 150], [470, 156]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="27" ry="12" transform={`rotate(${i * 37} ${x} ${y})`} />
          ))}
        </g>
        <path className="ws-sunbeam" d="M438 0 210 320H330L640 20V0Z" />
        <ellipse className="ws-lamp-glow" cx="150" cy="286" rx="150" ry="70" />
        <g className="ws-shadow"><ellipse cx="312" cy="308" rx="180" ry="9" /></g>
        <rect className="ws-desk" x="44" y="306" width="550" height="16" rx="2" />
        <path className="ws-legs" d="M70 322V400M566 322V400" />
        <rect className="ws-screen" x="214" y="142" width="216" height="128" rx="6" />
        <g className="ws-code">
          {[[230, 60, 0], [244, 96, 1], [244, 72, 2], [258, 110, 0], [258, 54, 1], [244, 130, 2], [230, 40, 0]].map(([x, w, tone], i) => (
            <rect key={i} className={`ws-code-${tone}`} x={x} y={158 + i * 15} width={w} height="5" rx="2" />
          ))}
        </g>
        <path className="ws-stand" d="M308 270h28l6 34h-40Z" />
        <rect className="ws-keys" x="268" y="296" width="108" height="10" rx="3" />
        <g className="ws-lamp">
          <path d="M108 226c6-34 78-34 84 0Z" />
          <path className="ws-lamp-stem" d="M150 226V304M128 305h44" />
        </g>
        <g className="ws-pot"><path d="M468 286h34l-6 20h-22Z" /><path className="ws-stem" d="M485 286v-26" /><ellipse cx="476" cy="262" rx="12" ry="6" /><ellipse cx="496" cy="254" rx="12" ry="6" /></g>
        <g className="ws-duck" onPointerEnter={() => setNodded(true)} onClick={() => setNodded(true)}>
          <g transform="translate(402 306)">
            <ellipse cx="0" cy="-10" rx="16" ry="10" fill="#f4c430" />
            <g className={nodded ? "ws-duck-head is-nodding" : "ws-duck-head"}>
              <circle cx="9" cy="-24" r="9" fill="#f4c430" />
              <path d="M16-24h9l-8 5Z" fill="#e07b1a" />
              <circle cx="11" cy="-27" r="1.6" fill="#141413" />
            </g>
          </g>
        </g>
      </svg>
      <button type="button" className="workspace-lamp" aria-pressed={night} onClick={() => setNight((value) => !value)}>
        <Lamp size={16} aria-hidden="true" />
        Switch studio lighting
      </button>
      <span className="sr-only" role="status">{night ? "After-hours lighting. A rubber duck has turned up beside the keyboard." : ""}</span>
    </div>
  );
}
