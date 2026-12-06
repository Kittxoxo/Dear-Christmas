"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fetchJson } from "@/lib/fetch-json";
import type { WallLetter } from "@/lib/public-data";
import LetterModal from "./LetterModal";
import { OrnamentIcon } from "./Ornament";

/** Every approved letter as an ornament with the recipient's name, newest first. */
export default function LettersWall({ initial, initialHasMore }: { initial: WallLetter[]; initialHasMore: boolean }) {
  const [letters, setLetters] = useState(initial);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  // Quietly pick up newly approved letters every 2 minutes.
  useEffect(() => {
    const id = setInterval(async () => {
      if (document.hidden) return;
      try {
        const { ok, data } = await fetchJson<{ letters: WallLetter[] }>("/api/letters/recent?page=0", { cache: "no-store" });
        if (!ok) return;
        setLetters((cur) => {
          const known = new Set(cur.map((l) => l.id));
          const fresh = data.letters.filter((l) => !known.has(l.id));
          return fresh.length ? [...fresh, ...cur] : cur;
        });
      } catch {
        /* offline */
      }
    }, 120_000);
    return () => clearInterval(id);
  }, []);

  const loadMore = async () => {
    setLoading(true);
    try {
      const next = page + 1;
      const { ok, data } = await fetchJson<{ letters: WallLetter[]; hasMore: boolean }>(`/api/letters/recent?page=${next}`, { cache: "no-store" });
      if (ok) {
        setLetters((cur) => {
          const known = new Set(cur.map((l) => l.id));
          return [...cur, ...data.letters.filter((l) => !known.has(l.id))];
        });
        setHasMore(data.hasMore);
        setPage(next);
      }
    } finally {
      setLoading(false);
    }
  };

  const close = useCallback(() => setOpen(null), []);
  const navigate = useCallback((i: number) => setOpen(Math.max(0, Math.min(letters.length - 1, i))), [letters.length]);

  if (letters.length === 0) {
    return (
      <div className="card mx-auto max-w-xl px-6 py-12 text-center">
        <p className="font-serif text-2xl italic text-forest">No letters have been hung yet.</p>
        <p className="mt-2 font-sans text-ink/60">Letters appear here once the council approves them.</p>
        <Link href="/write" className="btn-primary mt-6">
          Write the first letter
        </Link>
      </div>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {letters.map((l, i) => (
          <li key={l.id} className="rise" style={{ animationDelay: `${Math.min(i, 24) * 30}ms` }}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="card group flex w-full flex-col items-center px-3 pb-4 pt-3 text-center transition hover:-translate-y-1 hover:shadow-glow focus:outline-none focus-visible:ring-4 focus-visible:ring-forest/20"
              aria-label={`Open a letter for ${l.recipient.name}`}
            >
              <span className="origin-top transition-transform duration-500 group-hover:rotate-6">
                <OrnamentIcon type={l.type} color={l.color} seed={l.seed} uid={`wall-${l.id.slice(0, 8)}-${i}`} size={62} />
              </span>
              <span className="mt-1 font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-ink/40">A letter for</span>
              <span className="mt-0.5 line-clamp-2 break-words font-serif text-lg font-semibold leading-tight text-forest">{l.recipient.name}</span>
            </button>
          </li>
        ))}
      </ul>

      {hasMore && (
        <div className="mt-8 text-center">
          <button type="button" onClick={loadMore} disabled={loading} className="btn-ghost">
            {loading ? "Unwrapping more…" : "Show more letters"}
          </button>
        </div>
      )}

      {open !== null && letters[open] && (
        <LetterModal
          letterId={letters[open].id}
          recipientName={letters[open].recipient.name}
          index={open}
          total={letters.length}
          onClose={close}
          onNavigate={navigate}
          extra={
            <Link href={`/tree/${letters[open].recipient.slug}`} className="rounded-full bg-forest px-5 py-2 font-sans text-sm font-semibold text-cream hover:bg-forest-deep">
              Visit {letters[open].recipient.name}&apos;s tree
            </Link>
          }
        />
      )}
    </>
  );
}
