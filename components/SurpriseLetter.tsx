"use client";

import Link from "next/link";
import { useState } from "react";
import LetterCard, { type LetterContent } from "./LetterCard";

type Surprise = LetterContent & { recipient: { name: string; slug: string } | null };

export default function SurpriseLetter() {
  const [letter, setLetter] = useState<Surprise | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "empty">("idle");

  const load = async () => {
    setState("loading");
    try {
      const res = await fetch(`/api/random${letter ? `?exclude=${letter.id}` : ""}`, { cache: "no-store" });
      const data = (await res.json()) as { letter: Surprise | null };
      if (!data.letter) {
        setLetter(null);
        setState("empty");
        return;
      }
      setLetter(data.letter);
      setState("idle");
    } catch {
      setState("empty");
    }
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <button type="button" onClick={load} disabled={state === "loading"} className="btn-primary">
        <span aria-hidden="true">🎁</span> {letter ? "Unwrap another surprise" : "Unwrap a little Christmas surprise"}
      </button>
      {state === "empty" && <p className="font-sans text-sm text-ink/60">No letters have been hung yet. Yours could be the first!</p>}
      {letter && (
        <div key={letter.id} className="unfold w-full max-w-xl">
          <LetterCard
            letter={letter}
            to={letter.recipient?.name ?? "someone special"}
            footer={
              letter.recipient ? (
                <Link href={`/tree/${letter.recipient.slug}`} className="font-sans text-sm font-semibold text-forest hover:underline">
                  Visit {letter.recipient.name}&apos;s tree →
                </Link>
              ) : (
                <p className="font-sans text-xs text-ink/50">A random letter from the School of Computing archive. Names are hidden in surprises.</p>
              )
            }
          />
        </div>
      )}
    </div>
  );
}
