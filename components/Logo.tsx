export default function Logo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" className={className} aria-hidden="true">
      <line x1="20" y1="0" x2="20" y2="9" stroke="#8E6E2E" strokeWidth="1.2" />
      <rect x="15" y="8" width="10" height="6" rx="1.5" fill="#C9A45C" />
      <circle cx="20" cy="30" r="16" fill="#B3282D" />
      <path d="M4.5 27 Q20 22 35.5 27 L35.5 31 Q20 26 4.5 31 Z" fill="#E6CD94" />
      <path d="M12 34 l8 5 l8 -5" fill="none" stroke="#FBF6EC" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="11" y="33" width="18" height="11" rx="1.5" fill="none" stroke="#FBF6EC" strokeWidth="1.6" />
      <ellipse cx="13" cy="22" rx="4" ry="2.4" fill="#fff" opacity=".35" transform="rotate(-30 13 22)" />
    </svg>
  );
}
