"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { fetchJson } from "@/lib/fetch-json";
import LetterCard, { type LetterContent } from "./LetterCard";

/**
 * Opens a letter from the tree. The letter is fetched from /api/letters/:id,
 * which only ever returns APPROVED letters.
 */
export default function LetterModal({
  letterId,
  recipientName,
  index,
  total,
  onClose,
  onNavigate,
  extra,
}: {
  letterId: string;
  recipientName: string;
  index: number;
  total: number;
  onClose: () => void;
  onNavigate: (index: number) => void;
  extra?: ReactNode;
}) {
  const [letter, setLetter] = useState<LetterContent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const cache = useRef(new Map<string, LetterContent>());

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const cached = cache.current.get(letterId);
    if (cached) {
      setLetter(cached);
      return;
    }
    setLetter(null);
    fetchJson<LetterContent>(`/api/letters/${letterId}`, { cache: "no-store" })
      .then(({ ok, data }) => {
        if (!ok) throw new Error(data.error ?? "This letter couldn't be opened.");
        return data as LetterContent;
      })
      .then((data) => {
        if (cancelled) return;
        cache.current.set(letterId, data);
        setLetter(data);
      })
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [letterId]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && index < total - 1) onNavigate(index + 1);
      if (e.key === "ArrowLeft" && index > 0) onNavigate(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [index, total, onClose, onNavigate]);

  return (
    <div
      className="fade-in fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-forest-night/70 p-3 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Letter ${index + 1} of ${total} for ${recipientName}`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative my-auto w-full max-w-xl">
        <button
          ref={closeRef}
          onClick={onClose}
          className="absolute -top-3 right-2 z-10 grid h-10 w-10 place-items-center rounded-full bg-cream text-xl text-forest shadow-card transition hover:rotate-90 hover:bg-white sm:-right-3"
          aria-label="Close letter"
        >
          ×
        </button>

        {letter ? (
          <div key={letter.id} className="unfold">
            <LetterCard
              letter={letter}
              to={recipientName}
              footer={
                <div>
                  <div className="flex items-center justify-between font-sans text-sm text-ink/60">
                  <button
                    onClick={() => onNavigate(index - 1)}
                    disabled={index === 0}
                    className="rounded-full px-3 py-1.5 font-semibold text-forest transition hover:bg-forest/5 disabled:opacity-30"
                  >
                    ← Previous
                  </button>
                  <span>
                    Ornament {index + 1} of {total}
                  </span>
                  <button
                    onClick={() => onNavigate(index + 1)}
                    disabled={index >= total - 1}
                    className="rounded-full px-3 py-1.5 font-semibold text-forest transition hover:bg-forest/5 disabled:opacity-30"
                  >
                    Next →
                  </button>
                  </div>
                  {extra && <div className="mt-3 flex justify-center">{extra}</div>}
                </div>
              }
            />
          </div>
        ) : (
          <div className="paper grid min-h-[280px] place-items-center rounded-[22px] p-10 text-center font-hand text-2xl text-forest">
            {error ?? <span className="animate-pulse">Unwrapping your letter…</span>}
          </div>
        )}
      </div>
    </div>
  );
}
