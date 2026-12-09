"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { HOME_PAGE_SIZE } from "@/lib/constants";
import { fetchJson } from "@/lib/fetch-json";
import type { WallLetter } from "@/lib/public-data";
import LetterModal from "./LetterModal";
import WallLetterCard from "./WallLetterCard";


const REFRESH_MS = 30_000;

type PageData = { letters: WallLetter[]; total: number };

/** Page numbers to show: 1 … 4 5 6 … 12 */
function pageList(current: number, count: number): (number | "…")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i);
  const set = new Set([0, count - 1, current - 1, current, current + 1].filter((p) => p >= 0 && p < count));
  const sorted = Array.from(set).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}

/**
 * The newest letters on the homepage, 9 per page with page numbers.
 * Checks for newly approved letters every 30 seconds, so the page stays up to date.
 */
export default function HomeLetters({ initial }: { initial: PageData }) {
  const [data, setData] = useState<PageData>(initial);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const topRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef(0);
  pageRef.current = page;
  const dataRef = useRef(data);
  dataRef.current = data;

  const load = useCallback(async (p: number, quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const { ok, data: d } = await fetchJson<PageData>(`/api/letters/recent?page=${p}&size=${HOME_PAGE_SIZE}`, { cache: "no-store" });
      if (!ok || pageRef.current !== p) return;
      if (quiet) {
        // gently mark letters that just arrived
        const known = new Set(dataRef.current.letters.map((l) => l.id));
        const added = d.letters.filter((l) => !known.has(l.id)).map((l) => l.id);
        if (added.length) {
          setFresh(new Set(added));
          setTimeout(() => setFresh(new Set()), 15_000);
        }
      }
      setData({ letters: d.letters, total: d.total });
    } catch {
      /* offline: keep what we have */
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  // keep the current page up to date
  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) load(pageRef.current, true);
    }, REFRESH_MS);
    const onVisible = () => !document.hidden && load(pageRef.current, true);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const goTo = (p: number) => {
    if (p === page) return;
    setPage(p);
    pageRef.current = p;
    setFresh(new Set());
    setOpen(null);
    load(p);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const pageCount = Math.max(1, Math.ceil(data.total / HOME_PAGE_SIZE));
  const letters = data.letters;
  const close = useCallback(() => setOpen(null), []);
  const navigate = useCallback((i: number) => setOpen(Math.max(0, Math.min(letters.length - 1, i))), [letters.length]);

  return (
    <div ref={topRef} className="scroll-mt-24">
      <div className="text-center">
        <p className="eyebrow">Fresh off the trees</p>
        <h2 className="mt-3 font-serif text-4xl font-semibold italic text-forest sm:text-5xl">Letters hanging right now</h2>
        <p className="mt-3 font-sans text-ink/60">New letters show up here as soon as the council approves them.</p>
      </div>

      {letters.length === 0 ? (
        <div className="card mx-auto mt-10 max-w-xl px-6 py-12 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/snoopy/snowman.png" alt="" width={302} height={420} className="mx-auto mb-4 h-32 w-auto" />
          <p className="font-serif text-2xl italic text-forest">No letters have been hung yet.</p>
          <Link href="/write" className="btn-primary mt-6">
            Write the first letter
          </Link>
        </div>
      ) : (
        <ul className={`mt-10 grid grid-cols-1 gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${loading ? "opacity-50" : ""}`} aria-busy={loading}>
          {letters.map((l, i) => (
            <li key={l.id} className={`rise relative ${fresh.has(l.id) ? "ring-4 ring-gold/60 rounded-[24px]" : ""}`} style={{ animationDelay: `${Math.min(i, 9) * 40}ms` }}>
              {fresh.has(l.id) && (
                <span className="absolute -top-3 left-5 z-10 rounded-full bg-berry px-3 py-0.5 font-sans text-xs font-bold uppercase tracking-wider text-cream shadow">New</span>
              )}
              <WallLetterCard letter={l} onOpen={() => setOpen(i)} />
            </li>
          ))}
        </ul>
      )}

      {pageCount > 1 && (
        <nav className="mt-10 flex flex-wrap items-center justify-center gap-2 font-sans" aria-label="Letter pages">
          <button type="button" onClick={() => goTo(page - 1)} disabled={page === 0 || loading} className="rounded-full px-4 py-2 text-sm font-bold text-forest transition hover:bg-forest/10 disabled:opacity-30">
            ← Newer
          </button>
          {pageList(page, pageCount).map((p, i) =>
            p === "…" ? (
              <span key={`gap-${i}`} className="px-1 text-ink/40">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => goTo(p)}
                aria-current={p === page ? "page" : undefined}
                className={`h-10 min-w-[2.5rem] rounded-full px-3 text-sm font-bold transition ${p === page ? "bg-forest text-cream shadow" : "text-forest hover:bg-forest/10"}`}
              >
                {p + 1}
              </button>
            ),
          )}
          <button type="button" onClick={() => goTo(page + 1)} disabled={page >= pageCount - 1 || loading} className="rounded-full px-4 py-2 text-sm font-bold text-forest transition hover:bg-forest/10 disabled:opacity-30">
            Older →
          </button>
        </nav>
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
    </div>
  );
}
