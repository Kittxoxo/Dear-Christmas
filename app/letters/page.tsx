import type { Metadata } from "next";
import LettersWall from "@/components/LettersWall";
import { getRecentLetters, type WallLetter } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "All Letters",
  description: "Every anonymous Christmas letter the School of Computing has hung so far, newest first.",
};
export const dynamic = "force-dynamic";

export default async function LettersPage() {
  let letters: WallLetter[] = [];
  let hasMore = false;
  try {
    ({ letters, hasMore } = await getRecentLetters(0));
  } catch {
    /* show the empty state */
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pt-10 sm:px-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/art/bg/header-banner.jpg" alt="Project: Unsent Letters" width={1600} height={400} className="mb-10 w-full rounded-[28px] shadow-card" />
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">See all letters</p>
        <h1 className="mt-3 font-serif text-5xl font-semibold italic text-forest sm:text-6xl">Every ornament so far</h1>
        <p className="mt-4 font-sans text-lg text-ink/70">
          The newest letters come first. Senders can stay anonymous or sign their name.
        </p>
      </div>
      <div className="mt-10">
        <LettersWall initial={letters} initialHasMore={hasMore} />
      </div>
    </div>
  );
}
