import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import Logo from "@/components/Logo";
import { getAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Council Sign-in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="hero-lights grid min-h-screen place-items-center px-5 py-12">
      <div className="w-full max-w-md rounded-[28px] bg-cream px-6 py-9 shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)] sm:px-9">
        <Logo className="mx-auto mb-3 h-20 w-20" />
        <p className="eyebrow text-center">CSC-SOC council only</p>
        <h1 className="mt-2 text-center font-serif text-3xl font-semibold italic text-forest">Council dashboard</h1>
        <p className="mt-2 text-center font-sans text-sm text-ink/60">Sign in to review letters before they hang on a tree.</p>
        <LoginForm />
      </div>
    </div>
  );
}
