import type { ReactNode } from "react";
import { ORNAMENT_COLORS, seeded, type OrnamentColor, type OrnamentType } from "@/lib/ornaments";

/**
 * Draws one ornament centred on (0,0) with its hanging hook above.
 * Pure SVG + deterministic from `seed`, so an ornament looks identical
 * on the tree, in the letter card, in the confirmation and in link previews.
 */
export function OrnamentShape({
  type,
  color,
  seed,
  r = 14,
  uid,
}: {
  type: OrnamentType;
  color: OrnamentColor;
  seed: number;
  r?: number;
  uid: string; // unique per rendered ornament, for gradient/clip ids
}) {
  const c = ORNAMENT_COLORS[color] ?? ORNAMENT_COLORS.gold;
  const rand = seeded(seed);
  const tilt = (rand() - 0.5) * 14;
  const pattern = Math.floor(rand() * 3);
  const grad = `g-${uid}`;
  const clip = `c-${uid}`;
  const shine = `s-${uid}`;

  const defs = (
    <defs>
      <radialGradient id={grad} cx="35%" cy="30%" r="75%">
        <stop offset="0%" stopColor={c.light} />
        <stop offset="55%" stopColor={c.base} />
        <stop offset="100%" stopColor={c.dark} />
      </radialGradient>
      <radialGradient id={shine} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <clipPath id={clip}>
        <circle r={r} />
      </clipPath>
    </defs>
  );

  const cap = (top: number) => (
    <g>
      <rect x={-r * 0.3} y={top - r * 0.32} width={r * 0.6} height={r * 0.38} rx={r * 0.08} fill="#C9A45C" stroke="#8E6E2E" strokeWidth={0.6} />
      <circle cy={top - r * 0.42} r={r * 0.14} fill="none" stroke="#8E6E2E" strokeWidth={0.9} />
    </g>
  );

  const highlight = <ellipse cx={-r * 0.38} cy={-r * 0.42} rx={r * 0.32} ry={r * 0.2} fill={`url(#${shine})`} transform={`rotate(-30 ${-r * 0.38} ${-r * 0.42})`} />;

  let body: ReactNode;
  let capTop = -r;

  switch (type) {
    case "striped":
      body = (
        <g>
          <circle r={r} fill={`url(#${grad})`} />
          <g clipPath={`url(#${clip})`} opacity={0.9}>
            {pattern === 0 ? (
              [-0.45, 0.05, 0.55].map((k) => <rect key={k} x={-r} y={r * k - r * 0.09} width={r * 2} height={r * 0.18} fill={c.accent} />)
            ) : (
              <path d={`M${-r} ${-r * 0.1} Q ${-r / 2} ${-r * 0.4} 0 ${-r * 0.1} T ${r} ${-r * 0.1} L ${r} ${r * 0.18} Q ${r / 2} ${-r * 0.12} 0 ${r * 0.18} T ${-r} ${r * 0.18} Z`} fill={c.accent} />
            )}
          </g>
          {highlight}
        </g>
      );
      break;
    case "dotted": {
      const dots = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + rand();
        const d = r * (0.35 + rand() * 0.35);
        return { x: Math.cos(a) * d, y: Math.sin(a) * d, s: r * (0.1 + rand() * 0.06) };
      });
      body = (
        <g>
          <circle r={r} fill={`url(#${grad})`} />
          <circle r={r * 0.12} fill={c.accent} />
          {dots.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={d.s} fill={c.accent} opacity={0.95} />
          ))}
          {highlight}
        </g>
      );
      break;
    }
    case "star": {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 === 0 ? r * 1.15 : r * 0.5;
        return `${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`;
      }).join(" ");
      capTop = -r * 1.15;
      body = (
        <g>
          <polygon points={pts} fill={`url(#${grad})`} stroke={c.dark} strokeWidth={0.6} strokeLinejoin="round" />
          <circle r={r * 0.16} fill={c.accent} />
        </g>
      );
      break;
    }
    case "bell":
      capTop = -r * 1.05;
      body = (
        <g>
          <path
            d={`M0 ${-r * 1.05} C ${r * 0.55} ${-r * 1.05} ${r * 0.62} ${-r * 0.3} ${r * 0.7} ${r * 0.3} C ${r * 0.75} ${r * 0.62} ${r * 1.05} ${r * 0.7} ${r * 1.05} ${r * 0.86} L ${-r * 1.05} ${r * 0.86} C ${-r * 1.05} ${r * 0.7} ${-r * 0.75} ${r * 0.62} ${-r * 0.7} ${r * 0.3} C ${-r * 0.62} ${-r * 0.3} ${-r * 0.55} ${-r * 1.05} 0 ${-r * 1.05} Z`}
            fill={`url(#${grad})`}
            stroke={c.dark}
            strokeWidth={0.6}
          />
          <rect x={-r * 1.05} y={r * 0.62} width={r * 2.1} height={r * 0.2} fill={c.accent} opacity={0.9} />
          <circle cy={r * 1.02} r={r * 0.2} fill="#C9A45C" stroke="#8E6E2E" strokeWidth={0.5} />
          <path d={`M${-r * 0.3} ${-r * 0.6} Q ${-r * 0.42} 0 ${-r * 0.5} ${r * 0.4}`} stroke="#fff" strokeOpacity={0.5} strokeWidth={r * 0.12} fill="none" strokeLinecap="round" />
        </g>
      );
      break;
    case "drop":
      capTop = -r * 1.25;
      body = (
        <g>
          <path
            d={`M0 ${-r * 1.25} C ${r * 0.3} ${-r * 0.75} ${r * 0.95} ${-r * 0.2} ${r * 0.85} ${r * 0.35} C ${r * 0.75} ${r * 0.9} ${r * 0.25} ${r * 1.0} 0 ${r * 1.5} C ${-r * 0.25} ${r * 1.0} ${-r * 0.75} ${r * 0.9} ${-r * 0.85} ${r * 0.35} C ${-r * 0.95} ${-r * 0.2} ${-r * 0.3} ${-r * 0.75} 0 ${-r * 1.25} Z`}
            fill={`url(#${grad})`}
            stroke={c.dark}
            strokeWidth={0.5}
          />
          <ellipse cy={r * 0.25} rx={r * 0.8} ry={r * 0.12} fill={c.accent} opacity={0.85} />
          <ellipse cx={-r * 0.32} cy={-r * 0.35} rx={r * 0.16} ry={r * 0.38} fill="#fff" opacity={0.35} />
        </g>
      );
      break;
    case "heart":
      capTop = -r * 0.78;
      body = (
        <g>
          <path
            d={`M0 ${r * 1.0} C ${-r * 1.4} ${r * 0.05} ${-r * 1.15} ${-r * 1.05} ${-r * 0.5} ${-r * 0.95} C ${-r * 0.2} ${-r * 0.92} 0 ${-r * 0.7} 0 ${-r * 0.5} C 0 ${-r * 0.7} ${r * 0.2} ${-r * 0.92} ${r * 0.5} ${-r * 0.95} C ${r * 1.15} ${-r * 1.05} ${r * 1.4} ${r * 0.05} 0 ${r * 1.0} Z`}
            fill={`url(#${grad})`}
            stroke={c.dark}
            strokeWidth={0.6}
          />
          <ellipse cx={-r * 0.48} cy={-r * 0.5} rx={r * 0.22} ry={r * 0.14} fill="#fff" opacity={0.5} transform={`rotate(-25 ${-r * 0.48} ${-r * 0.5})`} />
        </g>
      );
      break;
    case "gift":
      capTop = -r * 1.05;
      body = (
        <g>
          <rect x={-r * 0.9} y={-r * 0.7} width={r * 1.8} height={r * 1.6} rx={r * 0.12} fill={`url(#${grad})`} stroke={c.dark} strokeWidth={0.6} />
          <rect x={-r * 0.16} y={-r * 0.7} width={r * 0.32} height={r * 1.6} fill={c.accent} />
          <rect x={-r * 0.9} y={-r * 0.05} width={r * 1.8} height={r * 0.28} fill={c.accent} />
          <path d={`M0 ${-r * 0.7} C ${-r * 0.7} ${-r * 1.3} ${-r * 0.8} ${-r * 0.5} 0 ${-r * 0.7} C ${r * 0.8} ${-r * 0.5} ${r * 0.7} ${-r * 1.3} 0 ${-r * 0.7} Z`} fill={c.accent} stroke={c.dark} strokeWidth={0.4} />
        </g>
      );
      break;
    case "snowflake": {
      const arms = Array.from({ length: 6 }, (_, i) => (i * 60 * Math.PI) / 180);
      body = (
        <g>
          <circle r={r} fill={`url(#${grad})`} />
          <g stroke={c.accent} strokeWidth={r * 0.09} strokeLinecap="round">
            {arms.map((a, i) => {
              const x = Math.cos(a) * r * 0.72;
              const y = Math.sin(a) * r * 0.72;
              const bx = Math.cos(a) * r * 0.42;
              const by = Math.sin(a) * r * 0.42;
              const l = r * 0.2;
              return (
                <g key={i}>
                  <line x1={0} y1={0} x2={x} y2={y} />
                  <line x1={bx} y1={by} x2={bx + Math.cos(a + 0.8) * l} y2={by + Math.sin(a + 0.8) * l} />
                  <line x1={bx} y1={by} x2={bx + Math.cos(a - 0.8) * l} y2={by + Math.sin(a - 0.8) * l} />
                </g>
              );
            })}
          </g>
          {highlight}
        </g>
      );
      break;
    }
    case "fox": {
      // A little fox-head ornament, in honor of the CSC-SOC fox
      capTop = -r * 0.72;
      body = (
        <g>
          <polygon points={`${-r * 0.9},${-r * 0.25} ${-r * 0.72},${-r * 1.2} ${-r * 0.15},${-r * 0.62}`} fill="#EE7A22" stroke="#B83A12" strokeWidth={0.5} />
          <polygon points={`${r * 0.9},${-r * 0.25} ${r * 0.72},${-r * 1.2} ${r * 0.15},${-r * 0.62}`} fill="#EE7A22" stroke="#B83A12" strokeWidth={0.5} />
          <polygon points={`${-r * 0.72},${-r * 0.4} ${-r * 0.64},${-r * 0.95} ${-r * 0.32},${-r * 0.6}`} fill="#B83A12" />
          <polygon points={`${r * 0.72},${-r * 0.4} ${r * 0.64},${-r * 0.95} ${r * 0.32},${-r * 0.6}`} fill="#B83A12" />
          <path d={`M${-r} ${-r * 0.35} Q ${-r * 0.95} ${r * 0.4} 0 ${r * 1.05} Q ${r * 0.95} ${r * 0.4} ${r} ${-r * 0.35} Q 0 ${-r * 1.0} ${-r} ${-r * 0.35} Z`} fill="#F08A2C" stroke="#B83A12" strokeWidth={0.5} />
          <path d={`M${-r * 0.9} ${r * 0.02} Q ${-r * 0.35} ${r * 0.05} 0 ${r * 0.42} Q ${r * 0.35} ${r * 0.05} ${r * 0.9} ${r * 0.02} Q ${r * 0.55} ${r * 0.72} 0 ${r * 1.05} Q ${-r * 0.55} ${r * 0.72} ${-r * 0.9} ${r * 0.02} Z`} fill="#FFFFFF" />
          <path d={`M${-r * 0.55} ${-r * 0.12} Q ${-r * 0.38} ${-r * 0.3} ${-r * 0.2} ${-r * 0.12}`} stroke="#2B2420" strokeWidth={r * 0.1} fill="none" strokeLinecap="round" />
          <path d={`M${r * 0.2} ${-r * 0.12} Q ${r * 0.38} ${-r * 0.3} ${r * 0.55} ${-r * 0.12}`} stroke="#2B2420" strokeWidth={r * 0.1} fill="none" strokeLinecap="round" />
          <ellipse cy={r * 0.86} rx={r * 0.14} ry={r * 0.1} fill="#2B2420" />
          {/* a holly berry in the letter's palette color */}
          <circle cx={r * 0.55} cy={-r * 0.62} r={r * 0.16} fill={c.base} stroke={c.dark} strokeWidth={0.4} />
        </g>
      );
      break;
    }
    case "bauble":
    default:
      body = (
        <g>
          <circle r={r} fill={`url(#${grad})`} />
          {pattern === 1 && <ellipse rx={r} ry={r * 0.22} fill="none" stroke={c.accent} strokeWidth={r * 0.1} opacity={0.9} />}
          {pattern === 2 && <circle r={r * 0.55} fill="none" stroke={c.accent} strokeWidth={r * 0.08} strokeDasharray={`${r * 0.2} ${r * 0.16}`} />}
          {highlight}
        </g>
      );
  }

  return (
    <g transform={`rotate(${tilt.toFixed(1)})`}>
      {defs}
      {body}
      {cap(capTop)}
    </g>
  );
}

/** Stand-alone ornament as its own little SVG (letter card header, confirmation screen). */
export function OrnamentIcon({
  type,
  color,
  seed,
  size = 64,
  uid,
  className,
}: {
  type: OrnamentType;
  color: OrnamentColor;
  seed: number;
  size?: number;
  uid: string;
  className?: string;
}) {
  return (
    <svg width={size} height={size * 1.25} viewBox="-24 -34 48 60" className={className} aria-hidden="true">
      <line x1={0} y1={-34} x2={0} y2={-20} stroke="#8E6E2E" strokeWidth={0.8} />
      <OrnamentShape type={type} color={color} seed={seed} r={15} uid={uid} />
    </svg>
  );
}
