const COLORS = ["#FFF4D6", "#B3282D", "#C9A45C", "#FFF4D6", "#2F6B4F", "#FFE3A3"];

/** A drooping string of fairy lights for the top of the page. */
export default function FairyLights({ count = 22 }: { count?: number }) {
  const bulbs = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const x = 10 + t * 980;
    const sag = Math.sin(t * Math.PI * 4) * 6 + 14;
    return { x, y: sag, c: COLORS[i % COLORS.length], d: ((i * 13) % 9) / 3 };
  });
  return (
    <svg viewBox="0 0 1000 40" preserveAspectRatio="none" className="pointer-events-none h-8 w-full" aria-hidden="true">
      <path
        d={`M0 6 ${bulbs.map((b) => `L${b.x} ${b.y - 6}`).join(" ")} L1000 6`}
        fill="none"
        stroke="#3B2A1A"
        strokeOpacity={0.45}
        strokeWidth={1}
      />
      {bulbs.map((b, i) => (
        <g key={i}>
          <rect x={b.x - 1.5} y={b.y - 7} width={3} height={3} fill="#5A4632" />
          <ellipse cx={b.x} cy={b.y} rx={3.2} ry={4.6} fill={b.c} className="bulb" style={{ animationDelay: `${b.d}s` }} />
        </g>
      ))}
    </svg>
  );
}
