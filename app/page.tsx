import Link from "next/link";
import ChristmasTree from "@/components/ChristmasTree";
import MessageOfTheDay from "@/components/MessageOfTheDay";
import SearchBox from "@/components/SearchBox";
import Snowfall from "@/components/Snowfall";
import StatsCounter from "@/components/StatsCounter";
import SurpriseLetter from "@/components/SurpriseLetter";
import { OrnamentIcon } from "@/components/Ornament";
import { COUNCIL_SHORT, UNIVERSITY } from "@/lib/constants";
import { ORNAMENT_COLOR_KEYS, ORNAMENT_TYPES, seeded } from "@/lib/ornaments";
import { getStats } from "@/lib/public-data";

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
    ornament: { type: "heart", color: "berry", seed: 11 },
  },
  {
    title: "The council takes a look",
    body: "CSC-SOC elves read every letter first, so every tree stays kind, safe and free of personal info.",
    ornament: { type: "bell", color: "gold", seed: 22 },
  },
  {
    title: "An ornament appears",
    body: "Once approved, your letter becomes a one-of-a-kind ornament hanging on their very own Christmas tree.",
    ornament: { type: "star", color: "gold", seed: 33 },
  },
  {
    title: "They find their tree",
    body: "They search their name, open each ornament and read every letter. Then they can share their tree.",
    ornament: { type: "snowflake", color: "midnight", seed: 44 },
  },
] as const;

export default async function Home() {
  const stats = await getStats();

  return (
    <>
      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="night absolute inset-x-3 top-2 bottom-0 rounded-[40px] sm:inset-x-6" aria-hidden="true" />
        <div className="absolute inset-x-3 top-2 bottom-0 overflow-hidden rounded-[40px] sm:inset-x-6">
          <Snowfall />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-8 pb-16 pt-14 text-cream sm:px-12 lg:grid-cols-[1.05fr_1fr] lg:gap-2 lg:pb-10 lg:pt-10">
          <div className="rise relative z-10 text-center lg:text-left">
            <p className="eyebrow !text-gold-light">
              {COUNCIL_SHORT} · {UNIVERSITY}
            </p>
            <h1 className="mt-4 font-serif text-6xl font-semibold italic leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl">
              Dear
              <br />
              Christmas,
            </h1>
            <p className="mt-5 font-hand text-3xl text-gold-light sm:text-4xl">Hang a little gratitude on someone&apos;s tree.</p>
            <p className="mx-auto mt-5 max-w-lg font-sans text-[17px] leading-relaxed text-cream/85 lg:mx-0">
              This Christmas, we&apos;re giving everyone a little space to say the things they might not always get to say. Send a letter to someone in our School of Computing
              community, share your gratitude, and leave a little Christmas magic on their tree. Every letter is anonymous, but every feeling is real.
            </p>

            <div className="mx-auto mt-8 flex max-w-lg flex-col gap-4 lg:mx-0">
              <Link href="/write" className="btn-primary w-full py-4 text-base sm:w-fit">
                <span aria-hidden="true">✉️</span> Write a Letter
              </Link>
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
      <section className="relative z-10 mx-auto -mt-2 max-w-5xl px-5 pt-12 sm:px-8">
        <p className="mb-4 text-center font-serif text-lg italic text-forest/80">The School of Computing, glowing a little brighter:</p>
        <StatsCounter initial={stats} />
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
              <div className="mx-auto w-fit">
                <OrnamentIcon type={s.ornament.type} color={s.ornament.color} seed={s.ornament.seed} uid={`step-${i}`} size={56} />
              </div>
              <h3 className="mt-3 font-serif text-xl font-semibold text-forest">{s.title}</h3>
              <p className="mt-2 font-sans text-[15px] leading-relaxed text-ink/70">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Message of the day ───────────────────────────── */}
      <section className="mx-auto max-w-4xl px-5 pt-24 sm:px-8">
        <MessageOfTheDay />
      </section>

      {/* ── Random letter discovery ──────────────────────── */}
      <section className="mx-auto max-w-4xl px-5 pt-24 text-center sm:px-8" id="surprise">
        <p className="eyebrow">A little Christmas surprise</p>
        <h2 className="mt-3 font-serif text-4xl font-semibold italic text-forest sm:text-5xl">Open a letter from the archive</h2>
        <p className="mx-auto mt-4 max-w-xl font-sans text-ink/70">Peek at the kindness being shared across the School of Computing. Every surprise is a real letter, approved by the council.</p>
        <div className="mt-8">
          <SurpriseLetter />
        </div>
      </section>

      {/* ── Closing ──────────────────────────────────────── */}
      <section className="mx-auto max-w-4xl px-5 pt-24 sm:px-8">
        <div className="night relative overflow-hidden rounded-[36px] px-6 py-14 text-center text-cream sm:px-14">
          <Snowfall density={0.6} />
          <p className="relative font-serif text-2xl italic leading-relaxed sm:text-3xl">
            Imagine searching your name and finding a Christmas tree filled with little ornaments. Each one holds a letter from someone who wanted you to know that you
            mattered to them.
          </p>
          <p className="relative mt-5 font-hand text-3xl text-gold-light">You may never know who sent it, but you&apos;ll know someone took the time.</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/write" className="btn-primary">
              Make someone&apos;s Christmas brighter
            </Link>
            <Link href="/find" className="btn bg-cream/10 text-cream ring-1 ring-cream/30 hover:bg-cream/20">
              Find a tree
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
