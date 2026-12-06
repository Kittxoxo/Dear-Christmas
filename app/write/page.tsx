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
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Write a letter</p>
        <h1 className="mt-3 font-serif text-5xl font-semibold italic text-forest sm:text-6xl">Say the little things</h1>
        <p className="mt-4 font-sans text-lg text-ink/70">
          A thank-you, a cheer, a Christmas greeting, or the words you never found the right moment for. Write it here, and it will hang on their tree as an ornament.
        </p>
      </div>

      <div className="mt-10">
        <WriteForm initialTo={to} />
      </div>

      <section id="privacy" className="mx-auto mt-16 max-w-3xl scroll-mt-24">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: "🕊️", title: "Always anonymous", body: "No sender names, no accounts. Recipients and visitors never see who wrote a letter." },
            { icon: "🔎", title: "Reviewed with care", body: "Council admins approve each letter first. Hurtful letters, threats and personal info never go up." },
            { icon: "🎄", title: "One letter, one ornament", body: "Every approved letter becomes exactly one ornament on the recipient's tree." },
          ].map((c) => (
            <div key={c.title} className="card px-5 py-6 text-center">
              <div className="text-3xl" aria-hidden="true">
                {c.icon}
              </div>
              <h2 className="mt-2 font-serif text-lg font-semibold text-forest">{c.title}</h2>
              <p className="mt-1 font-sans text-sm text-ink/70">{c.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
