"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicStats } from "@/lib/public-data";

function useCountUp(target: number) {
  const [value, setValue] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const begin = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 1200);
      const eased = 1 - Math.pow(1 - k, 3);
      setValue(Math.round(begin + (target - begin) * eased));
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return value;
}

function Stat({ value, label }: { value: number; label: string }) {
  const v = useCountUp(value);
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-6 text-center">
      <span className="font-serif text-4xl font-semibold tabular-nums text-forest sm:text-5xl">{v.toLocaleString()}</span>
      <span className="font-sans text-sm font-semibold uppercase tracking-[0.16em] text-ink/60">{label}</span>
    </div>
  );
}

/** Community counter. Refreshes every 90 seconds (and whenever the page is reopened). */
export default function StatsCounter({ initial }: { initial: PublicStats }) {
  const [stats, setStats] = useState(initial);
  useEffect(() => {
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/stats", { cache: "no-store" });
        if (res.ok) setStats(await res.json());
      } catch {
        /* offline */
      }
    };
    const id = setInterval(load, 90_000);
    const onVisible = () => !document.hidden && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <div className="card grid grid-cols-1 divide-y divide-[#EDE1C8] sm:grid-cols-3 sm:divide-x sm:divide-y-0" aria-live="polite">
      <Stat value={stats.letters} label="Letters sent" />
      <Stat value={stats.trees} label="Christmas trees" />
      <Stat value={stats.ornaments} label="Ornaments hung" />
    </div>
  );
}
