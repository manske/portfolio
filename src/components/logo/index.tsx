"use client";

import * as React from "react";

// The "nm" monogram: Inter Bold n and m at 300px, outlined, in the n's own coordinates (its text
// box at 0,0). The m sits behind the n, cut by CUT; on hover it slides right (globals.css) and
// comes out from behind the n as a whole letter (Figma "nm logo — hover", 5:60).
//   At rest it is the original logo: the m 104 right of the n, so the two share a stem, with the
//   original curl notch where the m's arch meets the n's shoulder. (Matched to the old outlines.)
//   The cut stays in place while the m moves, so the m slides out through it: below the notch it
//   is a straight edge about 12 right of the n, the gap the m comes out of. At 172 the m is past
//   it and whole, and the pair reads as a tight "nm".
// The cut is an SVG mask, so it works on any background.

/** Inter Bold "n", outlined (relative to its ink box). */
const N =
  "M45.38 71.16L45.38 165.77L0 165.77L0 2.13L43.25 2.13L43.25 31L45.17 31C48.79 21.48 54.87 13.96 63.39 8.42C71.91 2.81 82.24 0 94.39 0C105.75 0 115.66 2.49 124.11 7.46C132.56 12.43 139.13 19.53 143.82 28.76C148.51 37.93 150.85 48.86 150.85 61.58L150.85 165.77L105.47 165.77L105.47 69.67C105.54 59.66 102.98 51.85 97.8 46.24C92.61 40.55 85.48 37.71 76.38 37.71C70.28 37.71 64.88 39.03 60.19 41.65C55.58 44.28 51.95 48.12 49.33 53.16C46.77 58.13 45.45 64.13 45.38 71.16Z";
/** Inter Bold "m", outlined (relative to its ink box). */
const M =
  "M0 165.77L0 2.13L43.25 2.13L43.25 31L45.17 31C48.58 21.41 54.26 13.85 62.22 8.31C70.17 2.77 79.69 0 90.77 0C101.99 0 111.54 2.81 119.42 8.42C127.31 13.96 132.56 21.48 135.19 31L136.9 31C140.23 21.63 146.27 14.13 155.01 8.52C163.81 2.84 174.22 0 186.22 0C201.49 0 213.88 4.87 223.4 14.6C232.99 24.25 237.78 37.96 237.78 55.72L237.78 165.77L192.51 165.77L192.51 64.67C192.51 55.58 190.09 48.76 185.26 44.21C180.43 39.67 174.4 37.39 167.15 37.39C158.91 37.39 152.49 40.02 147.87 45.28C143.25 50.46 140.94 57.32 140.94 65.84L140.94 165.77L96.95 165.77L96.95 63.71C96.95 55.68 94.64 49.29 90.02 44.53C85.48 39.77 79.47 37.39 72.02 37.39C66.97 37.39 62.43 38.67 58.38 41.23C54.4 43.71 51.24 47.23 48.9 51.78C46.56 56.25 45.38 61.51 45.38 67.54L45.38 165.77L0 165.77Z";

/** Where each glyph's ink box sits in the n's text box (Figma 5:60). */
const INK = { x: 18.11, y: 125.23 };
/** The m's text box, right of the n's, at rest (the hover slides it to 172: see globals.css). */
const M_REST = 104;
/** Everything left of the original logo's notch curve (the m is hidden there). */
const CUT =
  "M184.39 133.74C180.43 136.51 174.2 143.53 174.2 143.53C174.2 143.53 178.16 150.45 179.35 157.38C180.34 163.31 180.63 166.58 180.63 166.58L180.63 400L-100 400L-100 0L184.39 0Z";

export const Logo = ({ className }: { className?: string }) => {
  const id = React.useId().replace(/:/g, "");
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      // The same footprint as the old logo (31 × 18px at the nav's 18px height, the same inset).
      viewBox="-29.1 82.37 435 251.5"
      overflow="visible"
      // On the svg, not the paths, so a CSS fill on .logo (the footer) still applies.
      fill="currentcolor"
      aria-hidden
    >
      <defs>
        <mask id={`${id}-cut`} maskUnits="userSpaceOnUse" x="-200" y="0" width="1000" height="500">
          <rect x="-200" y="0" width="1000" height="500" fill="#fff" />
          <path d={CUT} fill="#000" />
        </mask>
      </defs>
      <g mask={`url(#${id}-cut)`}>
        <g className="logo__m">
          <path d={M} transform={`translate(${INK.x + M_REST} ${INK.y})`} />
        </g>
      </g>
      <path d={N} transform={`translate(${INK.x} ${INK.y})`} />
    </svg>
  );
};
