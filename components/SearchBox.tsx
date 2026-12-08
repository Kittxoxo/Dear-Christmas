"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { normalizeName } from "@/lib/names";

export interface TreeResult {
  name: string;
  slug: string;
  count: number;
}

/**
 * Name search with autocomplete. Used on the homepage, the Find page and
 * the Write page (mode="pick", which fills the recipient field instead of navigating).
 */
export default function SearchBox({
  initial = "",
  mode = "navigate",
  onPick,
  onChange,
  placeholder = "Type a name, like Alex…",
  size = "lg",
  autoFocus,
  showAllResults,
  inputId,
}: {
  initial?: string;
  mode?: "navigate" | "pick";
  onPick?: (r: TreeResult) => void;
  onChange?: (value: string) => void;
  placeholder?: string;
  size?: "lg" | "md";
  autoFocus?: boolean;
  showAllResults?: (q: string, results: TreeResult[]) => void;
  inputId?: string;
}) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState(initial);
  const [results, setResults] = useState<TreeResult[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setResults([]);
      showAllResults?.("", []);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/recipients/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { results: TreeResult[] };
        setResults(data.results ?? []);
        showAllResults?.(term, data.results ?? []);
        setActive(-1);
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const choose = (r: TreeResult) => {
    setOpen(false);
    if (mode === "pick") {
      setQ(r.name);
      onChange?.(r.name);
      onPick?.(r);
    } else {
      router.push(`/tree/${r.slug}`);
    }
  };

  const submit = async () => {
    if (active >= 0 && results[active]) return choose(results[active]);
    const term = q.trim();
    if (mode !== "navigate" || !term) return;

    // Make sure we have fresh results for exactly what was typed.
    let list = results;
    try {
      const res = await fetch(`/api/recipients/search?q=${encodeURIComponent(term)}`);
      list = ((await res.json()) as { results: TreeResult[] }).results ?? [];
      setResults(list);
    } catch {
      /* use what we have */
    }

    const n = normalizeName(term);
    const exact = list.find((r) => normalizeName(r.name) === n);
    if (exact) return choose(exact);
    if (list.length === 1) return choose(list[0]);
    if (list.length > 1) return setOpen(true); // let them pick from the suggestions
    setOpen(false);
    setMissing(term);
  };

  const big = size === "lg";

  return (
    <div ref={boxRef} className="relative w-full">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className={`flex items-center gap-2 rounded-full border border-[#DCCDAE] bg-white/90 shadow-card backdrop-blur transition focus-within:border-forest focus-within:ring-4 focus-within:ring-forest/10 ${big ? "p-1.5 pl-5" : "p-1 pl-4"}`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-forest/60" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          id={inputId}
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            onChange?.(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(results.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(-1, a - 1));
            } else if (e.key === "Escape") setOpen(false);
          }}
          placeholder={placeholder}
          maxLength={40}
          autoComplete="off"
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label={mode === "pick" ? "Recipient's name" : "Search for a name"}
          className={`min-w-0 flex-1 bg-transparent font-sans text-ink placeholder:text-ink/40 focus:outline-none ${big ? "py-2.5 text-[17px]" : "py-2 text-[16px]"}`}
        />
        {mode === "navigate" && (
          <button type="submit" className={`btn-forest ${big ? "px-5 py-2.5" : "px-4 py-2 text-sm"}`}>
            Find tree
          </button>
        )}
        {mode === "pick" && loading && <span className="pr-4 text-xs text-ink/40">…</span>}
      </form>

      {open && q.trim() && (results.length > 0 || (!loading && mode === "navigate")) && (
        <ul id={listId} role="listbox" className="fade-in absolute left-0 right-0 top-full z-30 mt-2 max-h-80 overflow-auto rounded-2xl border border-[#E8DCC3] bg-[#FFFCF5] p-1.5 shadow-card">
          {results.map((r, i) => (
            <li key={r.slug} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(r)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left font-sans transition ${i === active ? "bg-forest/10" : "hover:bg-forest/5"}`}
              >
                <span className="flex items-center gap-2.5">
                  <span aria-hidden="true">🎄</span>
                  <span className="font-semibold text-forest">{r.name}</span>
                </span>
                <span className="shrink-0 text-xs text-ink/50">
                  {r.count} ornament{r.count === 1 ? "" : "s"}
                </span>
              </button>
            </li>
          ))}
          {results.length === 0 && mode === "navigate" && (
            <li className="px-3 py-3 font-sans text-sm text-ink/60">
              No decorated tree for “{q.trim()}” yet. Letters appear after the council reviews them.{" "}
              <a href={`/write?to=${encodeURIComponent(q.trim())}`} className="font-semibold text-berry underline-offset-2 hover:underline">
                Be the first to write them a letter →
              </a>
            </li>
          )}
          {mode === "pick" && results.length > 0 && (
            <li className="px-3 pb-1 pt-2 font-sans text-[11px] uppercase tracking-wider text-ink/40">Pick an existing tree so your ornament lands in the right place</li>
          )}
        </ul>
      )}

      {missing &&
        createPortal(
          <div
            className="fade-in fixed inset-0 z-[90] grid place-items-center bg-forest-night/70 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="no-tree-title"
            onClick={(e) => e.target === e.currentTarget && setMissing(null)}
          >
            <div className="rise w-full max-w-sm rounded-[28px] bg-cream px-6 pb-6 pt-7 text-center shadow-[0_30px_60px_-25px_rgba(0,0,0,.6)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/art/snoopy/snowman.png" alt="" width={302} height={420} className="mx-auto h-28 w-auto" />
              <h2 id="no-tree-title" className="mt-3 font-serif text-2xl font-semibold italic text-forest">
                No tree for “{missing}” yet
              </h2>
              <p className="mt-2 font-sans text-sm text-ink/65">
                Nobody has hung a letter for {missing} yet, or their letters are still being reviewed. Check the spelling, or be the first to write one!
              </p>
              <div className="mt-5 grid gap-2">
                <a href={`/write?to=${encodeURIComponent(missing)}`} className="btn-primary w-full">
                  Write {missing.split(" ")[0]} a letter
                </a>
                <button type="button" onClick={() => setMissing(null)} className="btn-ghost w-full" autoFocus>
                  Try another name
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
