"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fetchJson } from "@/lib/fetch-json";
import type { WallLetter } from "@/lib/public-data";
import LetterModal from "./LetterModal";
import WallLetterCard from "./WallLetterCard";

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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/snoopy/snowman.png" alt="" width={302} height={420} className="mx-auto mb-4 h-32 w-auto" />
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
      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {letters.map((l, i) => (
          <li key={l.id} className="rise" style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
            <WallLetterCard letter={l} onOpen={() => setOpen(i)} />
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
