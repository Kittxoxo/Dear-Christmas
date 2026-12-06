import Link from "next/link";
import FairyLights from "./FairyLights";
import Logo from "./Logo";

export default function Header() {
  return (
    <header className="relative z-20">
      <FairyLights />
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 pb-2 pt-1 sm:px-8">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="Dear Christmas home">
          <Logo className="h-10 w-10 shrink-0 transition-transform duration-500 group-hover:rotate-12 sm:h-12 sm:w-12" />
          <span className="whitespace-nowrap font-serif text-lg font-semibold italic tracking-tight text-forest sm:text-2xl">Dear Christmas</span>
        </Link>
        <div className="flex items-center gap-1 font-sans text-[13px] font-semibold sm:gap-2 sm:text-sm">
          <Link href="/find" className="whitespace-nowrap rounded-full px-2.5 py-2 text-forest transition hover:bg-forest/5 sm:px-4">
            Find a tree
          </Link>
          <Link href="/write" className="whitespace-nowrap rounded-full bg-forest px-3.5 py-2 text-cream transition hover:bg-forest-deep sm:px-4">
            Write a letter
          </Link>
        </div>
      </nav>
    </header>
  );
}
