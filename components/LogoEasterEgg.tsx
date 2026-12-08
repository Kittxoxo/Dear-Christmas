"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { createPortal } from "react-dom";
import { useRef, useState, type CSSProperties, type MouseEvent } from "react";
import Logo from "./Logo";

type Drop = { id: number; left: number; size: number; delay: number; duration: number; spin: number; drift: number };

/** The header logo. Tap it 3 times quickly and it rains Charlie Brown ornaments. */
export default function LogoEasterEgg() {
  const clicks = useRef<number[]>([]);
  const [drops, setDrops] = useState<Drop[]>([]);
  const nextId = useRef(0);

  const rain = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = reduced ? 10 : window.innerWidth < 640 ? 28 : 46;
    const batch: Drop[] = Array.from({ length: count }, () => ({
      id: nextId.current++,
      left: Math.random() * 100,
      size: 34 + Math.random() * 46,
      delay: Math.random() * 1.6,
      duration: 2.8 + Math.random() * 2.4,
      spin: (Math.random() - 0.5) * 720,
      drift: (Math.random() - 0.5) * 120,
    }));
    setDrops((d) => [...d, ...batch]);
    const ids = new Set(batch.map((b) => b.id));
    setTimeout(() => setDrops((d) => d.filter((x) => !ids.has(x.id))), 6800);
  };

  const onClick = (e: MouseEvent) => {
    const now = Date.now();
    clicks.current = [...clicks.current.filter((t) => now - t < 900), now];
    if (clicks.current.length >= 3) {
      e.preventDefault();
      clicks.current = [];
      rain();
    } else if (clicks.current.length > 1) {
      e.preventDefault(); // don't reload while someone is tapping quickly
    }
  };

  return (
    <>
      <Link href="/" onClick={onClick} className="group flex items-center gap-2.5" aria-label="Project: Unsent Letters home">
        <Logo className="h-10 w-10 shrink-0 transition-transform duration-500 group-hover:rotate-12 sm:h-12 sm:w-12" />
        <span className="whitespace-nowrap font-serif text-base font-semibold italic tracking-tight text-forest sm:text-2xl">Project: Unsent Letters</span>
      </Link>
      {drops.length > 0 &&
        createPortal(
        <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden" aria-hidden="true">
          {drops.map((d) => (
            <img
              key={d.id}
              src="/art/ornaments/charlie.png"
              alt=""
              width={180}
              height={200}
              className="cb-drop absolute top-0"
              style={
                {
                  left: `${d.left}%`,
                  width: d.size,
                  height: "auto",
                  animationDelay: `${d.delay}s`,
                  animationDuration: `${d.duration}s`,
                  "--spin": `${d.spin}deg`,
                  "--drift": `${d.drift}px`,
                } as CSSProperties
              }
            />
          ))}
        </div>,
          document.body,
        )}
    </>
  );
}
