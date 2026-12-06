"use client";

import { useEffect, useRef, useState } from "react";

// "Silent Night" (Franz Gruber, 1818, public domain) as a soft music box.
// Notes as semitones above middle C (C4); lengths in eighth notes (6/8 time).
const C4 = 0, D4 = 2, E4 = 4, F4 = 5, G4 = 7, A4 = 9, B4 = 11, C5 = 12, D5 = 14, E5 = 16, F5 = 17;
const MELODY: [number, number][] = [
  [G4, 3], [A4, 1], [G4, 2], [E4, 6],
  [G4, 3], [A4, 1], [G4, 2], [E4, 6],
  [D5, 4], [D5, 2], [B4, 6],
  [C5, 4], [C5, 2], [G4, 6],
  [A4, 4], [A4, 2], [C5, 3], [B4, 1], [A4, 2],
  [G4, 3], [A4, 1], [G4, 2], [E4, 6],
  [A4, 4], [A4, 2], [C5, 3], [B4, 1], [A4, 2],
  [G4, 3], [A4, 1], [G4, 2], [E4, 6],
  [D5, 4], [D5, 2], [F5, 3], [D5, 1], [B4, 2],
  [C5, 6], [E5, 6],
  [C5, 2], [G4, 2], [E4, 2], [G4, 3], [F4, 1], [D4, 2],
  [C4, 12],
];

const BASE_HZ = 523.25; // played one octave up (C5) for a music-box sparkle
const EIGHTH = 0.24; // seconds

export default function MusicToggle() {
  const [on, setOn] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    ctxRef.current?.close();
    ctxRef.current = null;
  };

  useEffect(() => stop, []);

  const playLoop = (ctx: AudioContext) => {
    const master = ctx.createGain();
    master.gain.value = 0.09;
    master.connect(ctx.destination);
    let t = ctx.currentTime + 0.1;
    for (const [semi, len] of MELODY) {
      const freq = BASE_HZ * Math.pow(2, semi / 12);
      for (const [mult, vol] of [[1, 1], [2, 0.25], [3, 0.08]] as const) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = mult === 1 ? "triangle" : "sine";
        osc.frequency.value = freq * mult;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.6, len * EIGHTH * 1.6));
        osc.connect(g).connect(master);
        osc.start(t);
        osc.stop(t + len * EIGHTH * 1.7 + 0.1);
      }
      t += len * EIGHTH;
    }
    const total = (t - ctx.currentTime + 2) * 1000;
    timerRef.current = setTimeout(() => ctxRef.current && playLoop(ctxRef.current), total);
  };

  const toggle = () => {
    if (on) {
      stop();
      setOn(false);
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    ctxRef.current = ctx;
    playLoop(ctx);
    setOn(true);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      className="inline-flex items-center gap-2 rounded-full border border-cream/25 bg-cream/10 px-4 py-2 font-sans text-sm font-semibold text-cream transition hover:bg-cream/20"
    >
      <span aria-hidden="true">{on ? "🔔" : "🔕"}</span>
      {on ? "Music on" : "Play soft music"}
    </button>
  );
}
