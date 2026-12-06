import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-6 pt-24 text-center">
      <p className="text-6xl" aria-hidden="true">
        🧭
      </p>
      <h1 className="mt-4 font-serif text-4xl font-semibold italic text-forest">This path is covered in snow</h1>
      <p className="mt-3 font-sans text-ink/70">We couldn&apos;t find that page. Maybe the tree you&apos;re looking for goes by another name?</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/find" className="btn-forest">
          Find a tree
        </Link>
        <Link href="/" className="btn-ghost">
          Back home
        </Link>
      </div>
    </div>
  );
}
