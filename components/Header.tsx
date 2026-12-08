import Link from "next/link";
import Logo from "./Logo";

export default function Header() {
  return (
    <header className="relative z-20">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 pb-2 pt-4 sm:px-8">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="Project: Unsent Letters home">
          <Logo className="h-10 w-10 shrink-0 transition-transform duration-500 group-hover:rotate-12 sm:h-12 sm:w-12" />
          <span className="whitespace-nowrap font-serif text-base font-semibold italic tracking-tight text-forest sm:text-2xl">Project: Unsent Letters</span>
        </Link>
        <div className="flex items-center gap-1 font-sans text-[13px] font-semibold sm:gap-2 sm:text-sm">
          <Link href="/letters" className="hidden whitespace-nowrap rounded-full px-2.5 py-2 text-forest transition hover:bg-forest/5 md:inline-block md:px-4">
            All letters
          </Link>
          <Link href="/find" className="hidden whitespace-nowrap rounded-full px-2.5 py-2 text-forest transition hover:bg-forest/5 md:inline-block md:px-4">
            Find a tree
          </Link>
          <Link href="/write" className="whitespace-nowrap rounded-full bg-forest px-3.5 py-2 text-cream transition hover:bg-forest-deep sm:px-4">
            Write a letter
          </Link>
        </div>
      </nav>
      {/* Phones: the extra links get their own row */}
      <div className="flex justify-center gap-2 px-5 pb-1 font-sans text-[13px] font-semibold md:hidden">
        <Link href="/letters" className="rounded-full border border-forest/15 bg-white/60 px-4 py-1.5 text-forest transition hover:bg-white">
          All letters
        </Link>
        <Link href="/find" className="rounded-full border border-forest/15 bg-white/60 px-4 py-1.5 text-forest transition hover:bg-white">
          Find a tree
        </Link>
      </div>
    </header>
  );
}
