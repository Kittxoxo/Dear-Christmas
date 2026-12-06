/**
 * Our little CSC-SOC fox, wearing a Christmas scarf.
 * Drawn in local coordinates with (0,0) at the paws; place it with `transform`.
 */
export function FoxFigure({ transform, wave = true }: { transform?: string; wave?: boolean }) {
  return (
    <g transform={transform} aria-hidden="true">
      {/* tail (behind the body) */}
      <g className={wave ? "fox-tail" : undefined}>
        <path d="M10 -2 C 30 0 38 -18 30 -34 C 26 -40 20 -40 18 -36 C 24 -26 22 -14 8 -10 Z" fill="#E8701F" />
        <path d="M30 -34 C 26 -40 20 -40 18 -36 C 21 -33 24 -32 27 -28 C 29 -30 30 -32 30 -34 Z" fill="#FFFFFF" />
      </g>
      {/* body + chest */}
      <path d="M-14 0 C -18 -14 -12 -30 0 -32 C 12 -30 18 -14 14 0 Z" fill="#EE7A22" />
      <path d="M-7 0 C -9 -10 -5 -22 0 -24 C 5 -22 9 -10 7 0 Z" fill="#FFF7EC" />
      <ellipse cx={-6} cy={-0.5} rx={4.2} ry={2.4} fill="#5A3A28" />
      <ellipse cx={6} cy={-0.5} rx={4.2} ry={2.4} fill="#5A3A28" />
      {/* scarf */}
      <path d="M-11 -30 Q 0 -25 11 -30 L 11 -26 Q 0 -21 -11 -26 Z" fill="#B3282D" />
      <path d="M4 -26 L 9 -15 L 4 -16 L 2 -25 Z" fill="#8C1C21" />
      {/* ears */}
      <polygon points="-12,-42 -9,-59 -2,-48" fill="#EE7A22" />
      <polygon points="12,-42 9,-59 2,-48" fill="#EE7A22" />
      <polygon points="-10,-45 -8.5,-54 -4.5,-48" fill="#B83A12" />
      <polygon points="10,-45 8.5,-54 4.5,-48" fill="#B83A12" />
      {/* head */}
      <path d="M-13.5 -44 Q -12 -33 0 -27.5 Q 12 -33 13.5 -44 Q 0 -55 -13.5 -44 Z" fill="#F08A2C" />
      <path d="M-12.5 -40 Q -5 -38.5 0 -33 Q 5 -38.5 12.5 -40 Q 8 -30.5 0 -27.5 Q -8 -30.5 -12.5 -40 Z" fill="#FFFFFF" />
      {/* happy closed eyes + nose */}
      <path d="M-7.5 -42 Q -5 -44.5 -2.5 -42" stroke="#2B2420" strokeWidth={1.3} fill="none" strokeLinecap="round" />
      <path d="M2.5 -42 Q 5 -44.5 7.5 -42" stroke="#2B2420" strokeWidth={1.3} fill="none" strokeLinecap="round" />
      <ellipse cx={0} cy={-29.6} rx={1.8} ry={1.3} fill="#2B2420" />
    </g>
  );
}

/** Stand-alone fox for page decorations. */
export default function Fox({ className = "h-20 w-20" }: { className?: string }) {
  return (
    <svg viewBox="-22 -62 60 66" className={className} aria-hidden="true">
      <FoxFigure />
    </svg>
  );
}
