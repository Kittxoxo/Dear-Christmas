import Link from "next/link";
import ChristmasTree from "@/components/ChristmasTree";
import HomeLetters from "@/components/HomeLetters";
import ShareStoryCard from "@/components/ShareStoryCard";
import SearchBox from "@/components/SearchBox";
import Snowfall from "@/components/Snowfall";
import StatsCounter from "@/components/StatsCounter";
import { COUNCIL_SHORT, HOME_PAGE_SIZE, UNIVERSITY } from "@/lib/constants";
import { ORNAMENT_COLOR_KEYS, ORNAMENT_TYPES, seeded } from "@/lib/ornaments";
import { getRecentLetters, getStats } from "@/lib/public-data";

export const dynamic = "force-dynamic";

// Decorative ornaments for the hero illustration (not letters).
const heroRand = seeded(2026);
const HERO_ORNAMENTS = Array.from({ length: 18 }, (_, i) => ({
  id: `hero-${i}-xxxxxxxx`,
  type: ORNAMENT_TYPES[Math.floor(heroRand() * ORNAMENT_TYPES.length)],
  color: ORNAMENT_COLOR_KEYS[Math.floor(heroRand() * ORNAMENT_COLOR_KEYS.length)],
  seed: Math.floor(heroRand() * 1e6),
}));

const STEPS = [
  {
    title: "Write a letter",
    body: "Choose someone from the School of Computing and tell them what they meant to you this year. No name needed.",
    img: "/art/snoopy/letter.png",
  },
  {
    title: "The council takes a look",
    body: "CSC-SOC elves read every letter first, so every tree stays kind, safe and free of personal info.",
    img: "/art/snoopy/mailing.png",
  },
  {
    title: "An ornament appears",
    body: "Once approved, your letter becomes a one-of-a-kind ornament hanging on their very own Christmas tree.",
    img: "/art/bg/snoopy-tree.png",
  },
  {
    title: "They find their tree",
    body: "They search their name, open each ornament and read every letter. Then they can share their tree.",
    img: "/art/snoopy/gift.png",
  },
] as const;

export default async function Home() {
  const [stats, firstLetters] = await Promise.all([
    getStats(),
    getRecentLetters(0, HOME_PAGE_SIZE).catch(() => ({ letters: [], total: 0, hasMore: false })),
  ]);

  return (
    <>
      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative z-20">
        <div className="hero-lights absolute inset-x-3 top-2 bottom-0 rounded-[40px] sm:inset-x-6" aria-hidden="true" />
        <div className="absolute inset-x-3 top-2 bottom-0 overflow-hidden rounded-[40px] sm:inset-x-6">
          <Snowfall />
        </div>

        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-6 px-8 pb-16 pt-14 text-cream sm:px-12 lg:grid-cols-[1.05fr_1fr] lg:gap-2 lg:pb-10 lg:pt-10">
          <div className="rise relative z-10 text-center lg:text-left">
            <p className="eyebrow !text-gold-light">
              🦊 {COUNCIL_SHORT} · {UNIVERSITY}
            </p>
            <h1 className="mt-4">
              <span className="sr-only">Project: Unsent Letters</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/art/bg/wordmark.png"
                alt=""
                width={1079}
                height={375}
                className="mx-auto w-full max-w-[520px] -rotate-2 drop-shadow-[0_12px_24px_rgba(0,0,0,.45)] lg:mx-0"
              />
            </h1>
            <p className="mt-5 font-hand text-3xl text-gold-light sm:text-4xl">Hang a little gratitude on someone&apos;s tree.</p>
            <p className="mx-auto mt-5 max-w-lg font-sans text-[17px] leading-relaxed text-cream/85 lg:mx-0">
              This Christmas, we&apos;re giving everyone a little space to say the things they might not always get to say. Send a letter to someone in our School of Computing
              community, share your gratitude, and leave a little Christmas magic on their tree. Every letter is anonymous, but every feeling is real.
            </p>

            <div className="mx-auto mt-8 flex max-w-lg flex-col gap-4 lg:mx-0">
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href="/write" className="btn-primary w-full py-4 text-base sm:w-fit">
                  <span aria-hidden="true">✉️</span> Write a Letter
                </Link>
                <Link href="/letters" className="btn w-full bg-cream/10 py-4 text-base text-cream ring-1 ring-cream/30 hover:bg-cream/20 sm:w-fit">
                  See all letters
                </Link>
              </div>
              <div>
                <p className="mb-2 font-sans text-xs font-bold uppercase tracking-[0.2em] text-cream/60">Find your Christmas tree</p>
                <SearchBox />
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[480px]">
            <ChristmasTree ornaments={HERO_ORNAMENTS} decorative className="h-auto w-full drop-shadow-[0_30px_50px_rgba(0,0,0,.4)]" />
          </div>
        </div>
      </section>

      {/* ── Community counter ─────────────────────────────── */}
      <section className="relative z-0 mx-auto -mt-2 max-w-5xl px-5 pt-12 sm:px-8">
        <p className="mb-4 text-center font-serif text-lg italic text-forest/80">The School of Computing, glowing a little brighter:</p>
        <StatsCounter initial={stats} />
      </section>

      {/* ── Newest letters, paged and kept up to date ───── */}
      <section className="mx-auto max-w-6xl px-5 pt-20 sm:px-8" id="letters">
        <HomeLetters initial={{ letters: firstLetters.letters, total: firstLetters.total }} />
      </section>

      {/* ── Share on Instagram stories ───────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pt-20 sm:px-8" id="link">
        <ShareStoryCard />
      </section>

      {/* ── How it works ─────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pt-24 sm:px-8" id="how">
        <div className="text-center">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-3 font-serif text-4xl font-semibold italic text-forest sm:text-5xl">How a letter becomes an ornament</h2>
        </div>
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card relative px-6 pb-7 pt-10 text-center">
              <span className="absolute left-5 top-4 font-serif text-5xl font-semibold italic text-gold/40">{i + 1}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.img} alt="" aria-hidden="true" className="mx-auto h-24 w-auto object-contain" loading="lazy" />
              <h3 className="mt-3 font-serif text-xl font-semibold text-forest">{s.title}</h3>
              <p className="mt-2 font-sans text-[15px] leading-relaxed text-ink/70">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

    </>
  );
}
