"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Letters" },
  { href: "/admin/recipients", label: "Recipients" },
];

export default function AdminNav() {
  const path = usePathname() ?? "";
  return (
    <nav className="flex gap-1 rounded-full bg-cream/10 p-1 font-sans text-sm font-semibold">
      {ITEMS.map((it) => {
        const active = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`rounded-full px-4 py-1.5 transition ${active ? "bg-cream text-forest" : "text-cream/80 hover:bg-cream/10 hover:text-cream"}`}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
