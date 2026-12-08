"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface Recipient {
  recipient_id: string;
  recipient_name: string;
  normalized_name: string;
  slug: string;
  date_created: string;
  approved: number;
  pending: number;
  total: number;
}

interface Dupe {
  a_id: string;
  a_name: string;
  b_id: string;
  b_name: string;
  score: number;
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init, headers: { "Content-Type": "application/json" } });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    window.location.href = "/admin/login";
    throw new Error("Signed out");
  }
  if (!res.ok) throw new Error((data as { error?: string }).error ?? "Request failed");
  return data as T;
}

function RenameCell({ r, onDone }: { r: Recipient; onDone: () => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(r.recipient_name);
  const [err, setErr] = useState<string | null>(null);
  if (!editing)
    return (
      <div className="flex items-center gap-2">
        <Link href={`/tree/${r.slug}`} target="_blank" className="font-serif text-lg font-semibold text-forest hover:underline">
          {r.recipient_name}
        </Link>
        <button onClick={() => setEditing(true)} className="font-sans text-xs font-semibold text-ink/50 hover:text-forest">
          rename
        </button>
      </div>
    );
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await api(`/api/admin/recipients/${r.recipient_id}`, { method: "PATCH", body: JSON.stringify({ name }) });
          setEditing(false);
          onDone();
        } catch (er) {
          setErr((er as Error).message);
        }
      }}
    >
      <input value={name} onChange={(e) => setName(e.target.value)} className="field w-56 py-1.5 text-sm" maxLength={40} autoFocus />
      <button className="rounded-full bg-forest px-3 py-1.5 font-sans text-xs font-bold text-cream">Save</button>
      <button type="button" onClick={() => setEditing(false)} className="font-sans text-xs text-ink/60">
        Cancel
      </button>
      {err && <span className="w-full font-sans text-xs text-berry">{err}</span>}
      <span className="w-full font-sans text-[11px] text-ink/50">Only the displayed name changes. The tree link /tree/{r.slug} stays the same.</span>
    </form>
  );
}

export default function RecipientsManager() {
  const [q, setQ] = useState("");
  const [list, setList] = useState<Recipient[]>([]);
  const [dupes, setDupes] = useState<Dupe[]>([]);
  const [source, setSource] = useState("");
  const [target, setTarget] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api<{ recipients: Recipient[]; duplicates: Dupe[] }>(`/api/admin/recipients?q=${encodeURIComponent(q)}`);
      setList(data.recipients);
      setDupes(data.duplicates);
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const nameOf = (id: string) => list.find((r) => r.recipient_id === id)?.recipient_name ?? "this recipient";

  const merge = async (src: string, tgt: string, srcName?: string, tgtName?: string) => {
    if (!src || !tgt || src === tgt) return setErr("Choose two different recipients.");
    const a = srcName ?? nameOf(src);
    const b = tgtName ?? nameOf(tgt);
    if (!window.confirm(`Move every letter from “${a}” onto “${b}”'s tree? “${a}”'s old link will redirect to “${b}”.`)) return;
    setErr(null);
    try {
      await api("/api/admin/recipients/merge", { method: "POST", body: JSON.stringify({ sourceId: src, targetId: tgt }) });
      setMsg(`Merged “${a}” into “${b}”.`);
      setSource("");
      setTarget("");
      load();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const remove = async (r: Recipient) => {
    if (!window.confirm(`Delete the empty profile “${r.recipient_name}”?`)) return;
    try {
      await api(`/api/admin/recipients/${r.recipient_id}`, { method: "DELETE" });
      load();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold italic text-forest sm:text-4xl">Recipients</h1>
        <p className="mt-1 font-sans text-sm text-ink/60">Fix how names are shown, and merge duplicates so each person has one tree.</p>
      </div>
      {dupes.length > 0 && (
        <section className="card px-5 py-5">
          <h2 className="font-serif text-xl font-semibold text-forest">Possible duplicates</h2>
          <p className="font-sans text-sm text-ink/60">These names look alike. Merge them if they&apos;re the same person, so they get one tree.</p>
          <ul className="mt-3 space-y-2">
            {dupes.map((d) => (
              <li key={`${d.a_id}-${d.b_id}`} className="flex flex-wrap items-center gap-2 rounded-xl bg-gold/10 px-3 py-2 font-sans text-sm">
                <strong>{d.a_name}</strong> ↔ <strong>{d.b_name}</strong>
                <span className="text-xs text-ink/50">{Math.round(d.score * 100)}% similar</span>
                <span className="flex-1" />
                <button onClick={() => merge(d.a_id, d.b_id, d.a_name, d.b_name)} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-forest hover:bg-forest/5">
                  Merge into {d.b_name}
                </button>
                <button onClick={() => merge(d.b_id, d.a_id, d.b_name, d.a_name)} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-forest hover:bg-forest/5">
                  Merge into {d.a_name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card px-5 py-5">
        <h2 className="font-serif text-xl font-semibold text-forest">Merge two profiles</h2>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <select value={source} onChange={(e) => setSource(e.target.value)} className="field sm:w-64">
            <option value="">Move letters from…</option>
            {list.map((r) => (
              <option key={r.recipient_id} value={r.recipient_id}>
                {r.recipient_name} ({r.total})
              </option>
            ))}
          </select>
          <span className="text-center font-sans text-sm text-ink/50">→</span>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className="field sm:w-64">
            <option value="">…onto this tree</option>
            {list.map((r) => (
              <option key={r.recipient_id} value={r.recipient_id}>
                {r.recipient_name} ({r.total})
              </option>
            ))}
          </select>
          <button onClick={() => merge(source, target)} className="btn-forest py-2.5">
            Merge
          </button>
        </div>
        {msg && <p className="mt-3 font-sans text-sm font-semibold text-forest">{msg}</p>}
        {err && <p className="mt-3 font-sans text-sm font-semibold text-berry">{err}</p>}
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
          <h2 className="font-serif text-xl font-semibold text-forest">All recipients ({list.length})</h2>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search names…" className="field max-w-xs py-2" />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] font-sans text-sm">
            <thead className="bg-forest/5 text-left text-xs uppercase tracking-wider text-ink/60">
              <tr>
                <th className="px-5 py-2">Name</th>
                <th className="px-3 py-2">Tree link</th>
                <th className="px-3 py-2 text-right">Approved</th>
                <th className="px-3 py-2 text-right">Pending</th>
                <th className="px-3 py-2 text-right">Total</th>
                <th className="px-5 py-2" />
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.recipient_id} className="border-t border-[#EFE4CD]">
                  <td className="px-5 py-2.5">
                    <RenameCell r={r} onDone={load} />
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs text-ink/60">/tree/{r.slug}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-forest">{r.approved}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-gold-deep">{r.pending}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{r.total}</td>
                  <td className="px-5 py-2.5 text-right">
                    {Number(r.total) === 0 && (
                      <button onClick={() => remove(r)} className="text-xs font-semibold text-berry hover:underline">
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
