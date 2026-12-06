import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import LogoutButton from "@/components/admin/LogoutButton";
import { getAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Council Dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-forest px-5 py-3 text-cream">
        <div className="flex items-center gap-4 font-sans text-sm font-semibold">
          <span className="font-serif text-lg italic">Elf workshop</span>
          <Link href="/admin" className="rounded-full px-3 py-1.5 hover:bg-cream/10">
            Letters
          </Link>
          <Link href="/admin/recipients" className="rounded-full px-3 py-1.5 hover:bg-cream/10">
            Recipients
          </Link>
        </div>
        <div className="flex items-center gap-3 font-sans text-sm">
          <span className="text-cream/70">Signed in as {admin.username}</span>
          <LogoutButton />
        </div>
      </div>
      <div className="pt-6">{children}</div>
    </div>
  );
}
