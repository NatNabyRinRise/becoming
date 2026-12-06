/** Pastel desert behind the Ring: lavender sky, soft clouds, dunes, cracked floor and two bare trees. */
export function DesertScene() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="ds-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e6d9f7" />
          <stop offset="0.55" stopColor="#f1def0" />
          <stop offset="1" stopColor="#f8e2dc" />
        </linearGradient>
        <linearGradient id="ds-dune-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d9d6" />
          <stop offset="1" stopColor="#ecc9c4" />
        </linearGradient>
        <linearGradient id="ds-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6dccf" />
          <stop offset="1" stopColor="#f0cdbd" />
        </linearGradient>
        <radialGradient id="ds-glow" cx="0.5" cy="0.62" r="0.5">
          <stop offset="0" stopColor="#fff2c9" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff2c9" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ds-bubble" cx="0.35" cy="0.3" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#f3e6ff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#d9c4f2" stopOpacity="0.6" />
        </radialGradient>
      </defs>
      <rect width="400" height="360" fill="url(#ds-sky)" />
      <rect width="400" height="360" fill="url(#ds-glow)" />
      {/* clouds */}
      <g fill="#fbeee8" opacity="0.9">
        <path d="M300 92c6-14 26-16 33-5 9-8 26-3 27 9 13 0 18 14 8 18h-78c-10-3-6-20 10-22z" />
        <path d="M8 168c5-10 20-11 26-3 8-5 20 0 20 8 10 1 12 11 4 13H2c-6-3-3-16 6-18z" opacity="0.8" />
      </g>
      {/* far dunes */}
      <path d="M0 250c40-18 80-22 120-12s70 8 110-6 100-14 170 6v122H0z" fill="url(#ds-dune-far)" />
      <path d="M0 268c60-14 110-6 160 2s120 4 240-12v102H0z" fill="#f1d3cb" />
      {/* floor */}
      <path d="M0 284c90-8 200-10 400-4v80H0z" fill="url(#ds-floor)" />
      {/* cracks */}
      <g fill="none" stroke="#d9a998" strokeWidth="1.1" strokeLinecap="round" opacity="0.75">
        <path d="M20 304l30 4 22-6 34 8 26-4 30 6M72 302l-6 18 14 14M106 310l4 20-12 16M132 306l18 16 30-2M180 320l-8 22M150 322l-10 18 18 18M200 300l24 10 30-4 26 8 32-6 40 6" />
        <path d="M224 310l-4 22 16 14M254 306l10 20-8 18M280 314l22 12 26-4M328 308l6 24-14 16M360 314l-10 20 22 14M10 330l40 6 30-4 40 10 50-4 60 8 60-6 50 8 50-4" />
      </g>
      {/* bare trees */}
      <g fill="none" stroke="#a8786a" strokeLinecap="round" strokeLinejoin="round">
        <path d="M352 292c-2-26 2-46 0-64m0 30c-10-8-14-16-14-28m14 18c10-8 18-14 20-30m-20 6c-4-10-2-20 4-28m12 14c6-2 10-6 12-12" strokeWidth="3" />
        <path d="M34 270c0-16 2-28 0-40m0 18c-6-6-10-10-10-18m10 10c6-4 10-10 12-18" strokeWidth="2" opacity="0.8" />
      </g>
      {/* dry grass and pebbles */}
      <g stroke="#d4a463" strokeWidth="1.4" strokeLinecap="round" opacity="0.85">
        <path d="M300 300l-6-14M304 300l2-16M308 300l8-12M70 286l-4-10M74 286l2-11" />
      </g>
      <ellipse cx="318" cy="318" rx="9" ry="5" fill="#cfa79a" />
      <ellipse cx="334" cy="322" rx="5" ry="3" fill="#d8b5a8" />
      {/* bubbles */}
      <g className="anim-float">
        <circle cx="64" cy="70" r="13" fill="url(#ds-bubble)" />
        <circle cx="46" cy="98" r="6" fill="url(#ds-bubble)" />
        <circle cx="346" cy="200" r="8" fill="url(#ds-bubble)" />
      </g>
    </svg>
  )
}
