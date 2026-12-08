"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { OrnamentData } from "@/lib/ornaments";
import ChristmasTree from "./ChristmasTree";
import LetterModal from "./LetterModal";
import ShareTree from "./ShareTree";
import Snowfall from "./Snowfall";
import StoryShare from "./StoryShare";

interface Props {
  name: string;
  slug: string;
  shareUrl: string;
  ornaments: (OrnamentData & { approvedAt: string })[];
  exists: boolean;
}

const NEW_MS = 48 * 3600 * 1000;

export default function TreeView({ name, slug, shareUrl, ornaments, exists }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const count = ornaments.length;

  // Show the "new" sparkle only after mount (avoids server/client clock mismatch).
  useEffect(() => setNow(Date.now()), []);

  // Keep the tree fresh: newly approved letters appear without a manual reload.
  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden && open === null) router.refresh();
    }, 120_000);
    return () => clearInterval(id);
  }, [router, open]);

  const close = useCallback(() => setOpen(null), []);
  const navigate = useCallback((i: number) => setOpen(Math.max(0, Math.min(count - 1, i))), [count]);

  const treeOrnaments = ornaments.map((o) => ({
    ...o,
    isNew: now !== null && now - new Date(o.approvedAt).getTime() < NEW_MS,
  }));

  return (
    <section className="hero-lights relative overflow-hidden rounded-[36px] px-4 pb-10 pt-10 text-cream shadow-[0_40px_80px_-40px_rgba(14,38,29,.9)] sm:px-10">
      {/* falling snow, behind the tree and text */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <Snowfall />
      </div>

      <div className="relative z-10 text-center">
        <p className="eyebrow !text-gold-light">A Christmas tree for</p>
        <h1 className="mt-3 break-words font-serif text-5xl font-semibold italic leading-tight sm:text-7xl">{name}</h1>
        <p className="mt-4 font-sans text-base text-cream/80 sm:text-lg">
          {count > 0 ? (
            <>
              <strong className="text-gold-light">
                {count} letter{count === 1 ? "" : "s"}
              </strong>{" "}
              · Look how much love your name holds this Christmas.
            </>
          ) : (
            "Your tree is waiting for its first little piece of Christmas magic."
          )}
        </p>
      </div>

      <div className="relative z-10 mx-auto mt-4 w-full max-w-[560px]">
        <ChristmasTree ornaments={treeOrnaments} onSelect={setOpen} className="h-auto w-full drop-shadow-[0_20px_40px_rgba(0,0,0,.35)]" label={`${name}'s Christmas tree`} />
        {count > 0 && <p className="-mt-2 text-center font-sans text-sm text-cream/70">Tap an ornament to open its letter</p>}
      </div>

      <div className="relative z-10 mt-8 flex flex-wrap items-center justify-center gap-3">
        <StoryShare label="Share on IG Story" tree={{ slug, name, count }} />
        {exists && count > 0 && <ShareTree url={shareUrl} name={name} />}
        <Link href={`/write?to=${encodeURIComponent(name)}`} className="btn bg-cream text-forest hover:-translate-y-0.5 hover:bg-white">
          {count > 0 ? `Add an ornament for ${name.split(" ")[0]}` : `Write the first letter`}
        </Link>
      </div>

      {count === 0 && (
        <p className="relative z-10 mx-auto mt-6 max-w-md text-center font-sans text-sm text-cream/60">
          Letters are reviewed by the council before they hang on a tree, so new ornaments may take a little while to appear.
        </p>
      )}

      {open !== null && ornaments[open] && (
        <LetterModal letterId={ornaments[open].id} recipientName={name} index={open} total={count} onClose={close} onNavigate={navigate} />
      )}
    </section>
  );
}
