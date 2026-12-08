import type { Metadata } from "next";
import Link from "next/link";
import SearchBox from "@/components/SearchBox";
import { getRecentTrees } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Find Your Christmas Tree",
  description: "Search a name to find their Christmas tree and read the letters hanging on it.",
};
export const dynamic = "force-dynamic";

function MiniTree({ count }: { count: number }) {
  const dots = Math.min(count, 7);
  const spots = [
    [20, 22], [14, 30], [26, 30], [20, 36], [10, 40], [30, 40], [20, 15],
  ];
  return (
    <svg viewBox="0 0 40 50" className="h-14 w-12" aria-hidden="true">
      <polygon points="20,4 6,24 12,24 2,42 38,42 28,24 34,24" fill="#2F6B4F" />
      <rect x="17" y="42" width="6" height="6" fill="#6B4226" />
      <polygon points="20,0 21.5,4 25,4 22,6.5 23,10 20,8 17,10 18,6.5 15,4 18.5,4" fill="#C9A45C" />
      {spots.slice(0, dots).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2.2} fill={["#B3282D", "#C9A45C", "#F3EBDD"][i % 3]} />
      ))}
    </svg>
  );
}

export default async function FindPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q ?? "").slice(0, 40);
  const recent = await getRecentTrees(18);

  return (
    <div className="mx-auto max-w-5xl px-5 pt-10 sm:px-8">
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
        <h2 className="text-center font-serif text-2xl font-semibold italic text-forest">Recently decorated trees</h2>
        {recent.length === 0 ? (
          <p className="mt-6 text-center font-sans text-ink/60">
            No trees have been decorated yet.{" "}
            <Link href="/write" className="font-semibold text-berry hover:underline">
              Write the very first letter →
            </Link>
          </p>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {recent.map((t) => (
              <li key={t.slug}>
                <Link href={`/tree/${t.slug}`} className="card flex items-center gap-3 px-4 py-3 transition hover:-translate-y-0.5 hover:shadow-glow">
                  <MiniTree count={Number(t.letter_count)} />
                  <span className="min-w-0">
                    <span className="block truncate font-serif text-lg font-semibold text-forest">{t.recipient_name}</span>
                    <span className="font-sans text-xs text-ink/60">
                      {t.letter_count} ornament{Number(t.letter_count) === 1 ? "" : "s"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
