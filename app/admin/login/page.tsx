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
    <div className="mx-auto max-w-md px-5 pt-16">
      <div className="card px-6 py-8 sm:px-8">
        <Logo className="mx-auto mb-3 h-20 w-20" />
        <p className="eyebrow text-center">CSC-SOC council only</p>
        <h1 className="mt-2 text-center font-serif text-3xl font-semibold italic text-forest">Elf workshop sign-in</h1>
        <p className="mt-2 text-center font-sans text-sm text-ink/60">Review letters before they hang on a tree.</p>
        <LoginForm />
      </div>
    </div>
  );
}
