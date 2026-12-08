import type { Metadata } from "next";
import WriteForm from "@/components/WriteForm";

export const metadata: Metadata = {
  title: "Write a Letter",
  description: "Write an anonymous Christmas letter to someone in the School of Computing community.",
};

export default async function WritePage({ searchParams }: { searchParams: Promise<{ to?: string | string[] }> }) {
  const sp = await searchParams;
  const to = (Array.isArray(sp.to) ? sp.to[0] : sp.to ?? "").slice(0, 40);

  return (
    <div className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
      {/* Header banner: the cozy room illustration, dimmed so the text reads clearly */}
      <div className="room-banner relative overflow-hidden rounded-[32px] px-6 pb-10 pt-8 text-center text-cream shadow-card sm:px-10 sm:pb-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/snoopy/letter.png" alt="" width={335} height={420} className="mx-auto mb-3 h-24 w-auto drop-shadow-[0_6px_14px_rgba(0,0,0,.35)] sm:h-28" />
        <p className="eyebrow !text-gold-light">Write a letter</p>
        <h1 className="mt-3 font-serif text-5xl font-semibold italic drop-shadow-[0_2px_10px_rgba(0,0,0,.45)] sm:text-6xl">Say the little things</h1>
        <p className="mx-auto mt-4 max-w-2xl font-sans text-lg text-cream/90 drop-shadow-[0_1px_6px_rgba(0,0,0,.5)]">
          A thank-you, a cheer, a Christmas greeting, or the words you never found the right moment for. Write it here, and it will hang on their tree as an ornament.
        </p>
      </div>

      <div className="mt-10">
        <WriteForm initialTo={to} />
      </div>

      <section id="privacy" className="mx-auto mt-16 max-w-3xl scroll-mt-24">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { title: "Anonymous to everyone", body: "No sender names, no accounts. Recipients and visitors never see who wrote a letter." },
            { title: "Kept safe", body: "Council admins read every letter before it goes up, so every tree stays kind." },
            { title: "One letter, one ornament", body: "Every approved letter becomes exactly one ornament on the recipient's tree." },
          ].map((c) => (
            <div key={c.title} className="card px-5 py-6 text-center">
              <h2 className="font-serif text-lg font-semibold text-forest">{c.title}</h2>
              <p className="mt-1 font-sans text-sm text-ink/70">{c.body}</p>
            </div>
          ))}
        </div>
        <details className="mx-auto mt-5 max-w-xl text-center font-sans text-xs text-ink/55">
          <summary className="cursor-pointer list-none underline decoration-dotted underline-offset-2 hover:text-ink/80">
            For everyone&apos;s safety, some basic technical info is kept for 45 days. What info?
          </summary>
          <p className="mt-2 leading-relaxed">
            Along with each letter we keep a random ID saved in your browser and an encrypted record of your network address, rough location (city) and
            device type. It is deleted after 45 days. Council admins can only open it if a letter involves threats or serious harm, and every time they do
            is logged. It is never shown to recipients or anyone else.
          </p>
        </details>
      </section>
    </div>
  );
}
