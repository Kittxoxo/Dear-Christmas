import Link from "next/link";
import { COUNCIL_NAME, COUNCIL_SHORT, UNIVERSITY } from "@/lib/constants";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="relative z-10 mt-24 border-t border-[#E8DCC3] bg-ivory/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-6 py-10 text-center font-sans text-sm text-ink/70">
        <Logo className="h-16 w-16" />
        <p className="font-serif text-lg italic text-forest">Every letter is a little ornament. Every ornament adds another light.</p>
        <p>
          A Christmas initiative of the <strong className="text-forest">{COUNCIL_NAME}</strong> ({COUNCIL_SHORT}) · {UNIVERSITY}
        </p>
        <p className="text-xs text-ink/50">
          Letters are anonymous to everyone and reviewed by the council before they appear. ·{" "}
          <Link href="/write#privacy" className="underline decoration-dotted underline-offset-2 hover:text-forest">
            How we keep it kind &amp; private
          </Link>
        </p>
      </div>
    </footer>
  );
}
