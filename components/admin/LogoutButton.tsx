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
      className="rounded-full bg-berry px-4 py-1.5 font-semibold text-cream hover:bg-berry-deep"
    >
      Sign out
    </button>
  );
}
