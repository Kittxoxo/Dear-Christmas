import type { ReactNode } from "react";
import type { OrnamentColor, OrnamentType } from "@/lib/ornaments";
import { OrnamentIcon } from "./Ornament";

export interface LetterContent {
  id: string;
  category: string | null;
  content: string;
  signoff?: string | null;
  ornament: { type: OrnamentType; color: OrnamentColor; seed: number };
}

/** The letter itself, styled as folded Christmas stationery. */
export default function LetterCard({ letter, to, footer }: { letter: LetterContent; to?: string | null; footer?: ReactNode }) {
  return (
    <article className="paper relative overflow-hidden rounded-[22px] border border-[#E6D6B5] px-6 pb-8 pt-10 shadow-[0_30px_60px_-25px_rgba(20,53,40,.55)] sm:px-10">
      {/* fold line + deckle edge */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[#D9C59C]/70 to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-[repeating-linear-gradient(90deg,#B3282D_0_14px,#FFFAF0_14px_22px,#2F6B4F_22px_36px,#FFFAF0_36px_44px)] opacity-80" aria-hidden="true" />

      <div className="flex items-start justify-between gap-4">
        <div>
          {letter.category && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-berry/10 px-3 py-1 font-sans text-xs font-bold uppercase tracking-[0.14em] text-berry">
              <span aria-hidden="true">🎀</span> {letter.category}
            </span>
          )}
          <p className="mt-4 font-hand text-3xl leading-none text-forest sm:text-4xl">Dear {to ?? "you"},</p>
        </div>
        <OrnamentIcon {...letter.ornament} uid={`card-${letter.id.slice(0, 8)}`} size={52} className="-mt-6 shrink-0 drop-shadow" />
      </div>

      <div className="mt-5 whitespace-pre-wrap break-words font-hand text-[23px] leading-[1.45] text-ink sm:text-[25px]">{letter.content}</div>

      <p className="mt-8 text-right font-hand text-2xl text-berry">— {letter.signoff ? letter.signoff : "someone who wanted you to know"} ♡</p>
      {footer && <div className="mt-6 border-t border-dashed border-[#DCCBA6] pt-4">{footer}</div>}
    </article>
  );
}
