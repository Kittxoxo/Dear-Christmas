"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { fetchJson } from "@/lib/fetch-json";

export default function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mt-6 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError(null);
        try {
          const { ok, data } = await fetchJson("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
          });
          if (!ok) throw new Error(data.error ?? "Sign-in failed.");
          router.replace("/admin");
          router.refresh();
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}
    >
      <label className="block">
        <span className="mb-1 block font-sans text-sm font-semibold text-forest">Username</span>
        <input className="field" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required maxLength={32} />
      </label>
      <label className="block">
        <span className="mb-1 block font-sans text-sm font-semibold text-forest">Password</span>
        <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required maxLength={200} />
      </label>
      {error && <p className="rounded-xl bg-berry/10 px-3 py-2 font-sans text-sm font-semibold text-berry">{error}</p>}
      <button className="btn-forest w-full" disabled={busy}>
        {busy ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}
