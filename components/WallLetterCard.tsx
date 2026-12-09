import Link from "next/link";
import type { WallLetter } from "@/lib/public-data";
import { OrnamentIcon } from "./Ornament";

export function isLongLetter(l: WallLetter): boolean {
  return l.content.length > 320 || l.content.split("\n").length > 8;
}

/** One approved letter as a card, used on the homepage and on "All letters". */
export default function WallLetterCard({ letter: l, onOpen }: { letter: WallLetter; onOpen?: () => void }) {
  const long = isLongLetter(l);
  return (
    <article className="paper relative flex h-full flex-col overflow-hidden rounded-[22px] border border-[#E6D6B5] px-6 pb-5 pt-7 shadow-card transition hover:-translate-y-1 hover:shadow-glow">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-[repeating-linear-gradient(90deg,#B3282D_0_14px,#FFFAF0_14px_22px,#2F6B4F_22px_36px,#FFFAF0_36px_44px)] opacity-80"
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <p className="font-hand text-3xl leading-tight text-forest">Dear {l.recipient.name},</p>
        <OrnamentIcon type={l.type} color={l.color} seed={l.seed} size={46} className="-mt-5 shrink-0" />
      </div>
      <p className={`mt-3 whitespace-pre-wrap break-words font-hand text-[22px] leading-[1.4] text-ink ${long ? "line-clamp-[8]" : ""}`}>{l.content}</p>
      <p className="mt-4 text-right font-hand text-xl text-berry">— {l.signoff ? l.signoff : "someone who wanted you to know"} ♡</p>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-dashed border-[#DCCBA6] pt-3 font-sans text-sm">
        <Link href={`/tree/${l.recipient.slug}`} className="font-semibold text-forest hover:underline">
          {l.recipient.name.split(" ")[0]}&apos;s tree →
        </Link>
        {long && onOpen && (
          <button type="button" onClick={onOpen} className="font-semibold text-berry hover:underline">
            Read the whole letter
          </button>
        )}
      </div>
    </article>
  );
}
