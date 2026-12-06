"use client";

import { useState } from "react";
import { normalizeName, slugify, validateRecipientName, displayName } from "@/lib/names";
import StoryShare from "./StoryShare";

/** "Get your own link": like NGL, post it on your IG story and friends send you anonymous letters. */
export default function GetLinkCard() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const check = validateRecipientName(name);
  const slug = check.ok ? slugify(normalizeName(check.value)) : "";

  return (
    <div className="card mx-auto max-w-3xl overflow-hidden">
      <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
        <div>
          <p className="eyebrow">Get letters on your IG story</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold italic text-forest sm:text-4xl">Your own letter link</h2>
          <p className="mt-2 font-sans text-ink/70">
            Post it on your Instagram story. Friends tap it, write you an anonymous Christmas letter, and it hangs on your tree.
          </p>
          <form
            className="mt-5 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (!check.ok) return setError(check.error);
              setError(null);
              setOpen(true);
            }}
          >
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="Your name, e.g. Kitt Dumas"
              maxLength={40}
              className="field"
              aria-label="Your name"
            />
            <button type="submit" className="btn-primary shrink-0">
              Get my link
            </button>
          </form>
          <p className={`mt-2 min-h-[1.25rem] font-sans text-sm ${error ? "text-berry" : "text-ink/50"}`}>
            {error ?? (slug ? `Your link: ${typeof window !== "undefined" ? window.location.host : ""}/to/${slug}` : "Use the name people know you by.")}
          </p>
        </div>
      </div>
      {check.ok && <StoryShare slug={slug} name={displayName(check.value)} kind="ask" open={open} onClose={() => setOpen(false)} />}
    </div>
  );
}
