"use client";

import { useId, useMemo, type KeyboardEvent } from "react";
import type { OrnamentData } from "@/lib/ornaments";
import { seeded } from "@/lib/ornaments";
import { CENTER_X, TIERS, garlandCount, giftCount, halfWidthAt, ornamentScale, slotFor } from "@/lib/treeLayout";
import { FoxFigure } from "./Fox";
import { OrnamentShape } from "./Ornament";

export interface TreeOrnament extends OrnamentData {
  isNew?: boolean;
}

interface Props {
  ornaments: TreeOrnament[];
  onSelect?: (index: number) => void;
  decorative?: boolean; // homepage hero: not clickable
  className?: string;
  label?: string;
}

function tierPath(top: number, bottom: number, hw: number) {
  const x0 = CENTER_X;
  const h = bottom - top;
  const scallops = 5;
  let d = `M${x0} ${top} C ${x0 + hw * 0.3} ${top + h * 0.35}, ${x0 + hw * 0.78} ${bottom - h * 0.12}, ${x0 + hw} ${bottom}`;
  const step = (hw * 2) / scallops;
  for (let i = 0; i < scallops; i++) {
    const xa = x0 + hw - step * i;
    const xb = xa - step;
    d += ` Q ${xa - step / 2} ${bottom + 13} ${xb} ${bottom + (i === scallops - 1 ? 0 : 1)}`;
  }
  d += ` C ${x0 - hw * 0.78} ${bottom - h * 0.12}, ${x0 - hw * 0.3} ${top + h * 0.35}, ${x0} ${top} Z`;
  return d;
}

function starPoints(cx: number, cy: number, R: number, r: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? R : r;
    return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }).join(" ");
}

const GARLAND_Y = [150, 225, 305, 385];
const LIGHT_COLORS = ["#FFF4D6", "#FFE3A3", "#FFF4D6", "#F7C873", "#FFF4D6", "#FFB4A2"];
const GIFTS = [
  { x: 112, w: 46, h: 34, c: "#B3282D", ribbon: "#E6CD94" },
  { x: 250, w: 40, h: 40, c: "#2F6B4F", ribbon: "#E6CD94" },
  { x: 150, w: 30, h: 24, c: "#C9A45C", ribbon: "#B3282D" },
  { x: 290, w: 34, h: 26, c: "#F3EBDD", ribbon: "#B3282D" },
  { x: 76, w: 32, h: 26, c: "#2A3E6B", ribbon: "#E6CD94" },
  { x: 36, w: 34, h: 28, c: "#7A3E5B", ribbon: "#F3EBDD" },
];

export default function ChristmasTree({ ornaments, onSelect, decorative, className, label }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const count = ornaments.length;
  const lit = count > 0;
  const scale = ornamentScale(count);
  const garlands = garlandCount(count);
  const gifts = giftCount(count);

  const garlandData = useMemo(
    () =>
      GARLAND_Y.slice(0, garlands).map((y, gi) => {
        const left = { x: CENTER_X - halfWidthAt(y) + 8, y };
        const right = { x: CENTER_X + halfWidthAt(y + 22) - 8, y: y + 22 };
        const ctrl = { x: CENTER_X, y: y + 38 };
        const bulbs = Array.from({ length: 9 }, (_, i) => {
          const t = (i + 0.5) / 9;
          const x = (1 - t) ** 2 * left.x + 2 * (1 - t) * t * ctrl.x + t ** 2 * right.x;
          const yy = (1 - t) ** 2 * left.y + 2 * (1 - t) * t * ctrl.y + t ** 2 * right.y;
          return { x, y: yy + 2, color: LIGHT_COLORS[(i + gi) % LIGHT_COLORS.length], delay: ((i * 7 + gi * 3) % 10) / 4 };
        });
        return { d: `M${left.x} ${left.y} Q ${ctrl.x} ${ctrl.y} ${right.x} ${right.y}`, bulbs };
      }),
    [garlands],
  );

  const placed = useMemo(
    () =>
      ornaments.map((o, i) => {
        const slot = slotFor(i);
        const rand = seeded(o.seed);
        const r = 12.5 * scale * (0.88 + rand() * 0.26);
        const stringLen = (5 + rand() * 7) * scale;
        return { o, i, x: slot.x, y: slot.y, r, stringLen, swayDelay: rand() * 4 };
      }),
    [ornaments, scale],
  );

  const handleKey = (e: KeyboardEvent<SVGGElement>, i: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect?.(i);
    }
  };

  return (
    <svg
      viewBox="0 0 400 520"
      className={className}
      role={decorative ? "img" : "group"}
      aria-label={label ?? (decorative ? "An illustrated Christmas tree" : `Christmas tree with ${count} ornament${count === 1 ? "" : "s"}`)}
    >
      <defs>
        <linearGradient id={`leaf-${uid}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#3C7C5B" />
          <stop offset="45%" stopColor="#2A6147" />
          <stop offset="100%" stopColor="#163B2B" />
        </linearGradient>
        <linearGradient id={`leafdark-${uid}`} x1="0" x2="1">
          <stop offset="0%" stopColor="#1E4A36" />
          <stop offset="100%" stopColor="#0F2A1F" />
        </linearGradient>
        <radialGradient id={`halo-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE7B0" stopOpacity={lit ? 0.55 : 0.18} />
          <stop offset="60%" stopColor="#FFE7B0" stopOpacity={lit ? 0.12 : 0.04} />
          <stop offset="100%" stopColor="#FFE7B0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`star-${uid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#FFF1C4" />
          <stop offset="100%" stopColor="#D9AE57" />
        </linearGradient>
        <filter id={`glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Warm halo behind the tree */}
      <ellipse cx={200} cy={270} rx={210} ry={250} fill={`url(#halo-${uid})`} className="tree-halo" />

      {/* Snowy ground */}
      <ellipse cx={200} cy={474} rx={188} ry={22} fill="#FFFFFF" opacity={0.95} />
      <ellipse cx={200} cy={470} rx={150} ry={12} fill="#EDE4D3" opacity={0.6} />

      {/* Trunk */}
      <path d="M184 436 L182 472 Q200 478 218 472 L216 436 Z" fill="#6B4226" />
      <path d="M200 438 L199 474" stroke="#4E2F1B" strokeWidth={2} opacity={0.5} />

      {/* Foliage tiers (bottom first so upper tiers overlap) */}
      {[...TIERS].reverse().map((t, i) => (
        <g key={i}>
          <path d={tierPath(t.top + 6, t.bottom + 6, t.hw + 2)} fill={`url(#leafdark-${uid})`} />
          <path d={tierPath(t.top, t.bottom, t.hw)} fill={`url(#leaf-${uid})`} />
          {/* a few needle strokes for texture */}
          <g stroke="#4F9472" strokeOpacity={0.35} strokeWidth={1.2} strokeLinecap="round">
            {Array.from({ length: 6 }, (_, k) => {
              const y = t.top + (t.bottom - t.top) * (0.35 + k * 0.1);
              const hw = halfWidthAt(y) * 0.6;
              const x = CENTER_X - hw + ((k * 37) % Math.max(1, hw * 2));
              return <path key={k} d={`M${x} ${y} l 7 -5`} />;
            })}
          </g>
        </g>
      ))}

      {/* Garlands + fairy lights (more appear as more letters arrive) */}
      {garlandData.map((g, gi) => (
        <g key={gi}>
          <path d={g.d} fill="none" stroke="#E6CD94" strokeWidth={1.4} strokeOpacity={0.75} strokeDasharray="1 3" strokeLinecap="round" />
          <path d={g.d} fill="none" stroke="#3B2A1A" strokeWidth={0.6} strokeOpacity={0.5} />
          {g.bulbs.map((b, bi) => (
            <circle key={bi} cx={b.x} cy={b.y} r={2.6} fill={b.color} className="twinkle" style={{ animationDelay: `${b.delay}s` }} filter={`url(#glow-${uid})`} />
          ))}
        </g>
      ))}

      {/* Ornaments */}
      {placed.map(({ o, i, x, y, r, stringLen, swayDelay }) => {
        const hookY = -r - stringLen - 2;
        const interactive = !decorative && !!onSelect;
        return (
          <g key={o.id} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <g className="ornament-drop" style={{ animationDelay: `${Math.min(i, 40) * 45}ms` }}>
              <g
                className={`ornament ${interactive ? "ornament-interactive" : ""}`}
                style={{ animationDelay: `${swayDelay.toFixed(2)}s` }}
                {...(interactive
                  ? {
                      role: "button",
                      tabIndex: 0,
                      "aria-label": `Open letter ${i + 1} of ${count}`,
                      onClick: () => onSelect?.(i),
                      onKeyDown: (e: KeyboardEvent<SVGGElement>) => handleKey(e, i),
                    }
                  : {})}
              >
                {/* invisible larger hit area for fingers */}
                {interactive && <circle r={Math.max(r + 6, 18)} cy={-2} fill="transparent" />}
                <line x1={0} y1={hookY} x2={0} y2={-r * 0.9} stroke="#8E6E2E" strokeWidth={0.7} />
                <circle cy={hookY} r={1.2} fill="#8E6E2E" />
                <OrnamentShape type={o.type} color={o.color} seed={o.seed} r={r} uid={`${uid}-${o.id.slice(0, 8)}-${i}`} />
                {interactive && <circle r={r + 4} className="ornament-focus" fill="none" stroke="#FFF4D6" strokeWidth={1.5} />}
                {o.isNew && (
                  <g className="sparkle" transform={`translate(${r * 0.9} ${-r * 0.9})`}>
                    <path d="M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z" fill="#FFF4D6" />
                  </g>
                )}
              </g>
            </g>
          </g>
        );
      })}

      {/* Gifts appear under well-loved trees */}
      {GIFTS.slice(0, gifts).map((g, i) => (
        <g key={i} className="gift-pop" style={{ animationDelay: `${300 + i * 120}ms` }}>
          <rect x={g.x} y={470 - g.h} width={g.w} height={g.h} rx={2} fill={g.c} />
          <rect x={g.x + g.w / 2 - 3} y={470 - g.h} width={6} height={g.h} fill={g.ribbon} />
          <rect x={g.x} y={470 - g.h * 0.62} width={g.w} height={5} fill={g.ribbon} />
          <path d={`M${g.x + g.w / 2} ${470 - g.h} c -10 -10 -14 0 0 0 c 14 0 10 -10 0 0`} fill="none" stroke={g.ribbon} strokeWidth={3} />
        </g>
      ))}

      {/* The CSC-SOC fox keeps every tree company */}
      <FoxFigure transform="translate(352 473) scale(1.15)" />

      {/* Star: unlit until the first letter is approved */}
      <g transform="translate(0 0)">
        {lit && <circle cx={200} cy={52} r={30} fill="#FFE7B0" opacity={0.35} className="star-pulse" />}
        <polygon
          points={starPoints(200, 52, 22, 9.5)}
          fill={lit ? `url(#star-${uid})` : "#F4EBD8"}
          stroke={lit ? "#B48A3C" : "#CDBF9F"}
          strokeWidth={1.2}
          strokeLinejoin="round"
          filter={lit ? `url(#glow-${uid})` : undefined}
        />
      </g>
    </svg>
  );
}
