/* eslint-disable @next/next/no-img-element */
import { ORNAMENT_ART, ornamentSrc, safeType, seeded, type OrnamentColor, type OrnamentType } from "@/lib/ornaments";

/**
 * One hand-drawn ornament (art by Kitt Dumas), centred on (0,0) inside an SVG.
 * `r` is roughly the ornament's radius; the drawing is scaled to match.
 * Returns the y position of the top of the drawing so the caller can attach a string.
 */
export function ornamentBox(type: OrnamentType, r: number) {
  const art = ORNAMENT_ART[safeType(type)];
  const h = r * 2.7;
  const w = (art.w / art.h) * h;
  return { w, h, top: -h / 2, loop: art.loop };
}

export function OrnamentShape({ type, seed, r = 14 }: { type: OrnamentType; color?: OrnamentColor; seed: number; r?: number; uid?: string }) {
  const t = safeType(type);
  const { w, h } = ornamentBox(t, r);
  const tilt = (seeded(seed)() - 0.5) * 12;
  return (
    <g transform={`rotate(${tilt.toFixed(1)})`}>
      <image href={ornamentSrc(t)} x={-w / 2} y={-h / 2} width={w} height={h} preserveAspectRatio="xMidYMid meet" />
    </g>
  );
}

/** Stand-alone ornament (letter cards, confirmation screen, admin, All Letters wall). */
export function OrnamentIcon({
  type,
  seed,
  size = 64,
  className,
}: {
  type: OrnamentType;
  color?: OrnamentColor;
  seed: number;
  size?: number;
  uid?: string;
  className?: string;
}) {
  const t = safeType(type);
  const art = ORNAMENT_ART[t];
  const h = size * 1.15;
  const w = (art.w / art.h) * h;
  const tilt = (seeded(seed)() - 0.5) * 10;
  return (
    <span
      className={`inline-flex flex-col items-center justify-end ${className ?? ""}`}
      style={{ width: Math.max(w, size * 0.6), height: h + 12 }}
      aria-hidden="true"
    >
      {!art.loop && <span className="block h-3 w-px bg-[#8E6E2E]" />}
      <img src={ornamentSrc(t)} alt="" width={Math.round(w)} height={Math.round(h)} style={{ transform: `rotate(${tilt.toFixed(1)}deg)` }} draggable={false} />
    </span>
  );
}
