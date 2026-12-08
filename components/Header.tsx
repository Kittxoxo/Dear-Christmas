import Link from "next/link";
import LogoEasterEgg from "./LogoEasterEgg";

export default function Header() {
  return (
    <header className="relative z-20">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 pb-2 pt-4 sm:px-8">
        <LogoEasterEgg />
        <div className="flex items-center gap-1 font-sans text-[13px] font-semibold sm:gap-2 sm:text-sm">
          <Link href="/letters" className="hidden whitespace-nowrap rounded-full px-2.5 py-2 text-forest transition hover:bg-forest/5 md:inline-block md:px-4">
            All letters
          </Link>
          <Link href="/find" className="hidden whitespace-nowrap rounded-full px-2.5 py-2 text-forest transition hover:bg-forest/5 md:inline-block md:px-4">
            Find a tree
          </Link>
          <Link href="/write" className="hidden whitespace-nowrap rounded-full bg-forest px-4 py-2 text-cream transition hover:bg-forest-deep md:inline-block">
            Write a letter
          </Link>
          {/* Phones: Write a letter and All letters are on the page itself, so the green button is Find a tree */}
          <Link href="/find" className="whitespace-nowrap rounded-full bg-forest px-3.5 py-2 text-cream transition hover:bg-forest-deep md:hidden">
            Find a tree
          </Link>
        </div>
      </nav>
    </header>
  );
}
