"use client";

import { useId, useMemo, type KeyboardEvent } from "react";
import type { OrnamentData } from "@/lib/ornaments";
import { seeded } from "@/lib/ornaments";
import { CENTER_X, TIERS, garlandCount, giftCount, halfWidthAt, ornamentScale, slotFor } from "@/lib/treeLayout";
import { OrnamentShape, ornamentBox } from "./Ornament";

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


const GARLAND_Y = [150, 225, 305, 385];
// Hand-drawn gifts (art by Kitt Dumas): [file, x, width, height]
const GIFTS: [string, number, number, number][] = [
  ["red-stripes", 104, 50, 65],
  ["green", 238, 50, 52],
  ["yellow", 152, 34, 50],
  ["blue", 280, 60, 46],
  ["red", 66, 28, 57],
  ["red-stripes", 34, 34, 44],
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
        const hw = halfWidthAt(y + 10) - 6;
        return { x: CENTER_X - hw, y, w: hw * 2, tilt: gi % 2 === 0 ? 4 : -4 };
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
        <radialGradient id={`starglow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF6D8" stopOpacity="1" />
          <stop offset="35%" stopColor="#FFE7B0" stopOpacity="0.75" />
          <stop offset="70%" stopColor="#FFD98A" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFD98A" stopOpacity="0" />
        </radialGradient>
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

      {/* Hand-drawn light strings (more appear as more letters arrive) */}
      {garlandData.map((g, gi) => (
        <image
          key={gi}
          href="/art/deco/lights-long.png"
          x={g.x}
          y={g.y}
          width={g.w}
          height={g.w * 0.118}
          transform={`rotate(${g.tilt} ${g.x + g.w / 2} ${g.y})`}
          className="twinkle-soft"
          style={{ animationDelay: `${gi * 0.7}s` }}
          preserveAspectRatio="none"
        />
      ))}

      {/* Ornaments */}
      {placed.map(({ o, i, x, y, r, stringLen, swayDelay }) => {
        const box = ornamentBox(o.type, r);
        const hookY = box.top - stringLen;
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
                {interactive && <circle r={Math.max(r + 8, 18)} fill="transparent" />}
                <line x1={0} y1={hookY} x2={0} y2={box.top + (box.loop ? 3 : 1)} stroke="#8E6E2E" strokeWidth={0.7} />
                <circle cy={hookY} r={1.2} fill="#8E6E2E" />
                <OrnamentShape type={o.type} seed={o.seed} r={r} />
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
      {GIFTS.slice(0, gifts).map(([file, x, w, h], i) => (
        <image key={i} href={`/art/gifts/${file}.png`} x={x} y={474 - h} width={w} height={h} className="gift-pop" style={{ animationDelay: `${300 + i * 120}ms` }} />
      ))}

      {/* Felix, the CSC-SOC fox (art by Kitt Dumas), keeps every tree company */}
      <image href="/art/felix/felix-1.png" x={322} y={398} width={70} height={84} className="felix-bob" />

      {/* Star: unlit until the first letter is approved */}
      <g transform="translate(0 0)">
        {/* soft warm glow that pulses behind the star (brighter once letters arrive) */}
        <circle cx={200} cy={52} r={58} fill={`url(#starglow-${uid})`} opacity={lit ? 1 : 0.6} className="star-pulse" />
        {/* Kitt's hand-drawn star, used only as the tree topper */}
        <image
          href="/art/ornaments/star.png"
          x={200 - 27}
          y={52 - 26}
          width={54}
          height={51}
          filter={`url(#glow-${uid})`}
          className="star-twinkle"
        />
      </g>
    </svg>
  );
}
