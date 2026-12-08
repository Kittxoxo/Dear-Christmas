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
        {letters.map((l, i) => {
          const long = l.content.length > 320 || l.content.split("\n").length > 8;
          return (
            <li key={l.id} className="rise" style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
              <article className="paper relative flex h-full flex-col overflow-hidden rounded-[22px] border border-[#E6D6B5] px-6 pb-5 pt-7 shadow-card transition hover:-translate-y-1 hover:shadow-glow">
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-[repeating-linear-gradient(90deg,#B3282D_0_14px,#FFFAF0_14px_22px,#2F6B4F_22px_36px,#FFFAF0_36px_44px)] opacity-80"
                  aria-hidden="true"
                />
                <div className="flex items-start justify-between gap-3">
                  <p className="font-hand text-3xl leading-tight text-forest">Dear {l.recipient.name},</p>
                  <OrnamentIcon type={l.type} color={l.color} seed={l.seed} size={46} className="-mt-5 shrink-0" />
                </div>
                <p className={`mt-3 whitespace-pre-wrap break-words font-hand text-[22px] leading-[1.4] text-ink ${long ? "line-clamp-[8]" : ""}`}>{l.content}</p>
                <p className="mt-4 text-right font-hand text-xl text-berry">— {l.signoff ? l.signoff : "someone who wanted you to know"} ♡</p>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-dashed border-[#DCCBA6] pt-3 font-sans text-sm">
                  <Link href={`/tree/${l.recipient.slug}`} className="font-semibold text-forest hover:underline">
                    {l.recipient.name.split(" ")[0]}&apos;s tree →
                  </Link>
                  {long && (
                    <button type="button" onClick={() => setOpen(i)} className="font-semibold text-berry hover:underline">
                      Read the whole letter
                    </button>
                  )}
                </div>
              </article>
            </li>
          );
        })}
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
