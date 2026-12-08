import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import AdminNav from "@/components/admin/AdminNav";
import LogoutButton from "@/components/admin/LogoutButton";
import Logo from "@/components/Logo";
import { getAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Council Dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <div className="min-h-screen bg-[#F3EEE3]">
      <header className="sticky top-0 z-40 bg-forest-deep text-cream shadow-[0_8px_24px_-12px_rgba(0,0,0,.5)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <Logo className="h-10 w-10" />
            <div className="leading-tight">
              <p className="font-serif text-lg font-semibold italic">Project: Unsent Letters</p>
              <p className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-gold-light">Council dashboard</p>
            </div>
          </div>
          <AdminNav />
          <div className="flex items-center gap-2 font-sans text-sm">
            <Link href="/" target="_blank" className="rounded-full px-3 py-1.5 text-cream/80 hover:bg-cream/10 hover:text-cream">
              View site ↗
            </Link>
            <span className="hidden rounded-full bg-cream/10 px-3 py-1.5 text-cream/80 sm:inline">{admin.username}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-8">{children}</main>
    </div>
  );
}
