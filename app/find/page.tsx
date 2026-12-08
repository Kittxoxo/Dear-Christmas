import type { Metadata } from "next";
import Link from "next/link";
import ChristmasTree from "@/components/ChristmasTree";
import SearchBox from "@/components/SearchBox";
import { ORNAMENT_TYPES, seeded } from "@/lib/ornaments";
import { getRecentTrees } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Find Your Christmas Tree",
  description: "Search a name to find their Christmas tree and read the letters hanging on it.",
};
export const dynamic = "force-dynamic";

/** Decorative mini tree with one of Kitt's ornaments per letter (positions/ornaments are just for show). */
function previewOrnaments(slug: string, count: number) {
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rand = seeded(h);
  return Array.from({ length: Math.min(count, 40) }, (_, i) => ({
    id: `${slug}-${i}-preview`,
    type: ORNAMENT_TYPES[Math.floor(rand() * ORNAMENT_TYPES.length)],
    color: "gold" as const,
    seed: Math.floor(rand() * 1e6),
  }));
}

export default async function FindPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q ?? "").slice(0, 40);
  const recent = await getRecentTrees(18);

  return (
    <div className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
      <div className="mx-auto max-w-2xl text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/snoopy/gift.png" alt="" width={420} height={393} className="mx-auto mb-3 h-28 w-auto" />
        <p className="eyebrow">Find your Christmas tree</p>
        <h1 className="mt-3 font-serif text-5xl font-semibold italic text-forest sm:text-6xl">Every name holds a little magic</h1>
        <p className="mt-4 font-sans text-lg text-ink/70">Search a name from the School of Computing to see the tree that kindness has been decorating.</p>
      </div>
      <div className="mx-auto mt-8 max-w-xl">
        <SearchBox initial={q} autoFocus />
        <p className="mt-3 text-center font-sans text-xs text-ink/50">Capital letters, accents and extra spaces don&apos;t matter. “alex”, “ALEX” and “Álex” all find the same tree.</p>
      </div>

      <section className="mt-16">
        <h2 className="text-center font-serif text-3xl font-semibold italic text-forest">Recently decorated trees</h2>
        <p className="mt-2 text-center font-sans text-ink/60">Trees that just got a new ornament.</p>
        {recent.length === 0 ? (
          <p className="mt-6 text-center font-sans text-ink/60">
            No trees have been decorated yet.{" "}
            <Link href="/write" className="font-semibold text-berry hover:underline">
              Write the very first letter →
            </Link>
          </p>
        ) : (
          <ul className="mt-10 flex flex-wrap justify-center gap-6">
            {recent.map((t) => {
              const n = Number(t.letter_count);
              return (
                <li key={t.slug} className="w-full max-w-sm sm:w-80">
                  <Link
                    href={`/tree/${t.slug}`}
                    className="group block overflow-hidden rounded-[26px] border border-[#E8DCC3] bg-[#FFFCF5] shadow-card transition hover:-translate-y-1 hover:shadow-glow"
                  >
                    <div className="hero-lights px-4 pt-6">
                      <ChristmasTree ornaments={previewOrnaments(t.slug, n)} decorative className="mx-auto h-auto w-full max-w-[280px] drop-shadow-[0_14px_24px_rgba(0,0,0,.35)]" label={`${t.recipient_name}'s Christmas tree`} />
                    </div>
                    <div className="px-5 pb-5 pt-4 text-center">
                      <p className="truncate font-serif text-2xl font-semibold text-forest">{t.recipient_name}</p>
                      <p className="mt-0.5 font-sans text-sm text-ink/60">
                        {n} ornament{n === 1 ? "" : "s"}
                      </p>
                      <p className="mt-2 font-sans text-sm font-semibold text-berry opacity-80 transition group-hover:opacity-100">Visit tree →</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
