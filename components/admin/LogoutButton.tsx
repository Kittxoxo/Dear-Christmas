"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await fetch("/api/admin/logout", { method: "POST" });
        router.replace("/admin/login");
        router.refresh();
      }}
      className="rounded-full bg-cream/10 px-3 py-1.5 font-semibold hover:bg-cream/20"
    >
      Sign out
    </button>
  );
}
