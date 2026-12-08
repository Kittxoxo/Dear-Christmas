"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FLAG_LABELS, scanText, type FlagKind } from "@/lib/moderation";
import { safeColor, safeType } from "@/lib/ornaments";
import { OrnamentIcon } from "../Ornament";

type Status = "pending" | "approved" | "rejected" | "archived" | "all";

interface AdminLetter {
  letter_id: string;
  letter_category: string | null;
  letter_content: string;
  submission_date: string;
  moderation_status: Exclude<Status, "all">;
  ornament_type: string;
  ornament_color: string;
  ornament_seed: number;
  flags: FlagKind[];
  moderation_note: string | null;
  reviewed_at: string | null;
  approved_at: string | null;
  recipients: { recipient_id: string; recipient_name: string; slug: string };
  sender: { tag: string; count: number; blocked: boolean; device: { tag: string; count: number } | null } | null;
}

interface Stats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  archived: number;
  flagged_pending: number;
  recipients: number;
  trees: number;
  today: number;
}

interface HistoryRow {
  history_id: number;
  letter_id?: string | null;
  recipient_name?: string | null;
  admin_username: string | null;
  action: string;
  from_status: string | null;
  to_status: string | null;
  note: string | null;
  created_at: string;
}

const TABS: { key: Status; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "archived", label: "Archived" },
  { key: "all", label: "All" },
];

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-gold/20 text-gold-deep",
  approved: "bg-forest/10 text-forest",
  rejected: "bg-berry/10 text-berry",
  archived: "bg-ink/10 text-ink/70",
};

const fmt = (d: string) => new Date(d).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    window.location.href = "/admin/login";
    throw new Error("Signed out");
  }
  if (!res.ok) throw new Error((data as { error?: string }).error ?? "Request failed");
  return data as T;
}

/** Highlights words the automatic screen flagged, so moderators can spot them fast. */
function Highlighted({ text }: { text: string }) {
  const parts = useMemo(() => {
    const matches = scanText(text).filter((m) => m.text && m.text !== "ALL CAPS" && m.text !== "repeated characters");
    const out: { t: string; flag?: FlagKind }[] = [];
    let i = 0;
    for (const m of matches) {
      const at = text.indexOf(m.text, Math.max(i, m.index - 2));
      if (at < i || at === -1) continue;
      if (at > i) out.push({ t: text.slice(i, at) });
      out.push({ t: text.slice(at, at + m.text.length), flag: m.kind });
      i = at + m.text.length;
    }
    if (i < text.length) out.push({ t: text.slice(i) });
    return out;
  }, [text]);
  return (
    <p className="whitespace-pre-wrap break-words font-hand text-[22px] leading-snug text-ink">
      {parts.map((p, k) =>
        p.flag ? (
          <mark key={k} title={FLAG_LABELS[p.flag]} className="rounded bg-berry/20 px-0.5 text-berry-deep">
            {p.t}
          </mark>
        ) : (
          <span key={k}>{p.t}</span>
        ),
      )}
    </p>
  );
}

function LetterRow({ letter, onDone, onFilterSender, onFilterDevice }: { letter: AdminLetter; onDone: (msg: string) => void; onFilterSender: (tag: string) => void; onFilterDevice: (tag: string) => void }) {
  const [reveal, setReveal] = useState<{ ip: string; device: string; location: string; userAgent: string; recordedAt: string } | null>(null);

  const revealSender = async () => {
    const reason = window.prompt(
      "Why do you need to see this sender's network record?\n\nOnly do this for threats, harassment or serious harm. Your name and reason are saved in the moderation history.",
    );
    if (!reason) return;
    try {
      const data = await api<{ ip: string; device: string; location: string; userAgent: string; recordedAt: string }>(`/api/admin/letters/${letter.letter_id}/reveal`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      setReveal(data);
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const toggleBlock = async () => {
    if (!letter.sender) return;
    const tag = letter.sender.tag;
    if (letter.sender.blocked) {
      if (!window.confirm(`Unblock sender #${tag}? Their new letters will go to Pending again.`)) return;
      try {
        await api("/api/admin/senders", { method: "DELETE", body: JSON.stringify({ tag, device: letter.sender.device?.tag }) });
        onDone(`Unblocked sender #${tag}`);
      } catch (e) {
        setErr((e as Error).message);
      }
      return;
    }
    const reason = window.prompt(`Block sender #${tag}${letter.sender.device ? ` and device #${letter.sender.device.tag}` : ""}? Their future letters will be rejected automatically.\n\nReason (saved in the history):`);
    if (reason === null) return;
    try {
      await api("/api/admin/senders", { method: "POST", body: JSON.stringify({ tag, device: letter.sender.device?.tag, reason }) });
      onDone(`Blocked sender #${tag}`);
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const [note, setNote] = useState(letter.moderation_note ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryRow[] | null>(null);

  const act = async (action: "approve" | "reject" | "archive" | "restore" | "note") => {
    setBusy(true);
    setErr(null);
    try {
      await api(`/api/admin/letters/${letter.letter_id}`, { method: "PATCH", body: JSON.stringify({ action, note }) });
      const verbs = { approve: "Approved: the ornament is now on the tree", reject: "Rejected", archive: "Archived: removed from the tree", restore: "Moved back to pending", note: "Note saved" };
      onDone(`${verbs[action]} · letter for ${letter.recipients.recipient_name}`);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Permanently delete this letter for ${letter.recipients.recipient_name}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/letters/${letter.letter_id}`, { method: "DELETE", body: JSON.stringify({ reason: note }) });
      onDone(`Deleted letter for ${letter.recipients.recipient_name}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  const toggleHistory = async () => {
    if (history) return setHistory(null);
    const data = await api<{ history: HistoryRow[] }>(`/api/admin/letters/${letter.letter_id}/history`);
    setHistory(data.history);
  };

  const s = letter.moderation_status;
  const btn = "rounded-full px-4 py-2 font-sans text-sm font-bold transition disabled:opacity-50";

  return (
    <li className="card overflow-hidden">
      <div className="flex flex-col gap-4 p-5 sm:flex-row">
        <div className="flex shrink-0 flex-row items-center gap-3 sm:w-40 sm:flex-col sm:items-start">
          <OrnamentIcon type={safeType(letter.ornament_type)} color={safeColor(letter.ornament_color)} seed={letter.ornament_seed} uid={`adm-${letter.letter_id.slice(0, 8)}`} size={40} />
          <div className="font-sans text-xs text-ink/60">
            <span className={`inline-block rounded-full px-2 py-0.5 font-bold uppercase tracking-wider ${STATUS_STYLE[s]}`}>{s}</span>
            <div className="mt-1">Sent {fmt(letter.submission_date)}</div>
            {letter.reviewed_at && <div>Reviewed {fmt(letter.reviewed_at)}</div>}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 font-sans text-sm">
            <span className="text-ink/60">To</span>
            <Link href={`/tree/${letter.recipients.slug}`} target="_blank" className="font-serif text-lg font-semibold text-forest hover:underline">
              {letter.recipients.recipient_name}
            </Link>
            {letter.letter_category && <span className="rounded-full bg-berry/10 px-2.5 py-0.5 text-xs font-bold text-berry">{letter.letter_category}</span>}
            {letter.sender && (
              <button
                type="button"
                onClick={() => onFilterSender(letter.sender!.tag)}
                title="Show every letter from this sender"
                className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${letter.sender.blocked ? "bg-ink text-cream" : "bg-forest/10 text-forest hover:bg-forest/20"}`}
              >
                Sender #{letter.sender.tag}
                {letter.sender.count > 1 ? ` · ${letter.sender.count} letters` : ""}
                {letter.sender.blocked ? " · blocked" : ""}
              </button>
            )}
            {letter.sender?.device && (
              <button
                type="button"
                onClick={() => onFilterDevice(letter.sender!.device!.tag)}
                title="Show every letter from this device (same phone or browser, any network)"
                className="rounded-full bg-gold/20 px-2.5 py-0.5 font-mono text-xs font-bold text-gold-deep hover:bg-gold/30"
              >
                Device #{letter.sender.device.tag}
                {letter.sender.device.count > 1 ? ` · ${letter.sender.device.count} letters` : ""}
              </button>
            )}
            {letter.flags.map((f) => (
              <span key={f} className="rounded-full bg-berry px-2.5 py-0.5 text-xs font-bold text-cream">
                ⚠ {FLAG_LABELS[f] ?? f}
              </span>
            ))}
          </div>
          <div className="paper mt-3 rounded-2xl border border-[#EADBBB] px-4 py-3">
            <Highlighted text={letter.letter_content} />
          </div>
          <label className="mt-3 block">
            <span className="sr-only">Internal moderation note</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 1000))}
              rows={1}
              placeholder="Internal note (only council admins see this)"
              className="field resize-y py-2 text-sm"
            />
          </label>
          {err && <p className="mt-2 font-sans text-sm font-semibold text-berry">{err}</p>}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {s !== "approved" && (
              <button disabled={busy} onClick={() => act("approve")} className={`${btn} bg-forest text-cream hover:bg-forest-deep`}>
                ✓ Approve
              </button>
            )}
            {s !== "rejected" && (
              <button disabled={busy} onClick={() => act("reject")} className={`${btn} bg-berry text-cream hover:bg-berry-deep`}>
                ✕ Reject
              </button>
            )}
            {s !== "archived" && (
              <button disabled={busy} onClick={() => act("archive")} className={`${btn} border border-ink/20 text-ink/80 hover:bg-ink/5`}>
                {s === "approved" ? "Remove from tree (archive)" : "Archive"}
              </button>
            )}
            {s !== "pending" && (
              <button disabled={busy} onClick={() => act("restore")} className={`${btn} border border-ink/20 text-ink/80 hover:bg-ink/5`}>
                ↺ Back to pending
              </button>
            )}
            <button disabled={busy || note === (letter.moderation_note ?? "")} onClick={() => act("note")} className={`${btn} text-forest hover:bg-forest/5`}>
              Save note
            </button>
            <span className="flex-1" />
            {letter.sender && (
              <>
                <button disabled={busy} onClick={toggleBlock} className={`${btn} text-ink/60 hover:bg-ink/5`}>
                  {letter.sender.blocked ? "Unblock sender" : "Block sender"}
                </button>
                <button disabled={busy} onClick={revealSender} className={`${btn} text-ink/60 hover:bg-ink/5`} title="Only for threats or serious harm. Logged.">
                  Network info
                </button>
              </>
            )}
            <button onClick={toggleHistory} className={`${btn} text-ink/60 hover:bg-ink/5`}>
              {history ? "Hide history" : "History"}
            </button>
            <button disabled={busy} onClick={remove} className={`${btn} text-berry hover:bg-berry/10`}>
              Delete
            </button>
          </div>

          {reveal && (
            <div className="mt-3 rounded-2xl border border-berry/30 bg-berry/5 px-4 py-3 font-sans text-sm text-ink/80">
              <p className="font-bold text-berry">Confidential: for serious cases only. This view was logged.</p>
              <p className="mt-1">
                <strong>Network address (IP):</strong> <span className="font-mono">{reveal.ip}</span>
              </p>
              <p>
                <strong>Device:</strong> {reveal.device}
              </p>
              <p>
                <strong>Rough location:</strong> {reveal.location}
              </p>
              <p className="text-xs text-ink/55">Recorded {fmt(reveal.recordedAt)}. School Wi-Fi and mobile data are shared by many people, so an IP alone rarely identifies one person.</p>
              <button type="button" onClick={() => setReveal(null)} className="mt-2 text-xs font-semibold text-berry hover:underline">
                Hide
              </button>
            </div>
          )}
          {history && (
            <ol className="mt-3 space-y-1 border-l-2 border-gold/40 pl-4 font-sans text-xs text-ink/70">
              {history.map((h) => (
                <li key={h.history_id}>
                  <strong className="text-forest">{h.action}</strong>
                  {h.from_status && h.to_status && h.from_status !== h.to_status ? ` (${h.from_status} → ${h.to_status})` : ""}
                  {h.admin_username ? ` by ${h.admin_username}` : " (system)"} · {fmt(h.created_at)}
                  {h.note && <span className="block italic text-ink/50">“{h.note}”</span>}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </li>
  );
}

export default function Dashboard() {
  const [status, setStatus] = useState<Status>("pending");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [flagged, setFlagged] = useState(false);
  const [sender, setSender] = useState("");
  const [device, setDevice] = useState("");
  const [needsMigration, setNeedsMigration] = useState(false);
  const [page, setPage] = useState(0);
  const [letters, setLetters] = useState<AdminLetter[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<Stats | null>(null);
  const [activity, setActivity] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 30;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ status, page: String(page) });
      if (query) params.set("q", query);
      if (flagged) params.set("flagged", "1");
      if (sender) params.set("sender", sender);
      if (device) params.set("device", device);
      const [list, st, hist] = await Promise.all([
        api<{ letters: AdminLetter[]; total: number; needsMigration?: boolean }>(`/api/admin/letters?${params}`),
        api<Stats>("/api/admin/stats"),
        api<{ history: HistoryRow[] }>("/api/admin/history"),
      ]);
      setLetters(list.letters);
      setNeedsMigration(!!list.needsMigration);
      setTotal(list.total);
      setStats(st);
      setActivity(hist.history);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [status, query, flagged, page, sender, device]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(q.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const done = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
    load();
  };

  const statCards = stats
    ? [
        { label: "Pending review", value: stats.pending, tone: "text-gold-deep" },
        { label: "Flagged & pending", value: stats.flagged_pending, tone: "text-berry" },
        { label: "Approved ornaments", value: stats.approved, tone: "text-forest" },
        { label: "Trees with ornaments", value: stats.trees, tone: "text-forest" },
        { label: "Total submissions", value: stats.total, tone: "text-ink" },
        { label: "Last 24 hours", value: stats.today, tone: "text-ink" },
        { label: "Rejected", value: stats.rejected, tone: "text-ink/70" },
        { label: "Recipients", value: stats.recipients, tone: "text-ink/70" },
      ]
    : [];

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statCards.map((c) => (
          <div key={c.label} className="card px-4 py-4">
            <div className={`font-serif text-3xl font-semibold tabular-nums ${c.tone}`}>{c.value.toLocaleString()}</div>
            <div className="font-sans text-xs font-semibold uppercase tracking-wider text-ink/50">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
        <section>
          <div className="flex flex-wrap items-center gap-2">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setStatus(t.key);
                  setPage(0);
                }}
                className={`rounded-full px-4 py-2 font-sans text-sm font-bold transition ${status === t.key ? "bg-forest text-cream" : "bg-white/70 text-forest hover:bg-white"}`}
              >
                {t.label}
                {t.key === "pending" && stats ? ` (${stats.pending})` : ""}
              </button>
            ))}
            <label className="ml-auto flex items-center gap-2 font-sans text-sm font-semibold text-berry">
              <input type="checkbox" checked={flagged} onChange={(e) => { setFlagged(e.target.checked); setPage(0); }} className="h-4 w-4 accent-[#B3282D]" />
              Flagged only
            </label>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by recipient name…" className="field" />
            <a
              href="/api/admin/export"
              download
              className="btn-ghost shrink-0 whitespace-nowrap py-2.5"
              title="Download every letter (all statuses) as a spreadsheet backup"
            >
              ⬇ Download all letters (CSV)
            </a>
          </div>

          {needsMigration && (
            <p className="mt-4 rounded-xl bg-gold/15 px-4 py-3 font-sans text-sm text-ink/80">
              One-time setup needed: run <strong>supabase/migration-002-sender-safety.sql</strong> and <strong>migration-003-device-and-location.sql</strong> in the Supabase SQL Editor to turn on sender tags and network records.
            </p>
          )}
          {(sender || device) && (
            <p className="mt-4 flex items-center justify-between rounded-xl bg-forest/10 px-4 py-2 font-sans text-sm text-forest">
              <span>
                Showing every letter from <strong className="font-mono">{sender ? `Sender #${sender}` : `Device #${device}`}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setSender("");
                  setDevice("");
                }}
                className="font-semibold hover:underline"
              >
                Clear
              </button>
            </p>
          )}
          {error && <p className="mt-4 rounded-xl bg-berry/10 px-4 py-3 font-sans text-sm font-semibold text-berry">{error}</p>}

          <ul className="mt-4 space-y-4">
            {loading && letters.length === 0 && <li className="font-sans text-ink/60">Loading letters…</li>}
            {!loading && letters.length === 0 && (
              <li className="card px-6 py-10 text-center font-sans text-ink/60">{status === "pending" ? "🎉 The queue is empty. Every letter has been reviewed!" : "No letters here."}</li>
            )}
            {letters.map((l) => (
              <LetterRow
                key={`${l.letter_id}-${l.moderation_status}-${l.sender?.blocked ? "b" : ""}`}
                letter={l}
                onDone={done}
                onFilterSender={(tag) => {
                  setSender(tag);
                  setDevice("");
                  setStatus("all");
                  setPage(0);
                }}
                onFilterDevice={(tag) => {
                  setDevice(tag);
                  setSender("");
                  setStatus("all");
                  setPage(0);
                }}
              />
            ))}
          </ul>

          {total > pageSize && (
            <div className="mt-6 flex items-center justify-center gap-3 font-sans text-sm">
              <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="btn-ghost px-4 py-2">
                ← Newer
              </button>
              <span className="text-ink/60">
                Page {page + 1} of {Math.ceil(total / pageSize)}
              </span>
              <button disabled={(page + 1) * pageSize >= total} onClick={() => setPage((p) => p + 1)} className="btn-ghost px-4 py-2">
                Older →
              </button>
            </div>
          )}
        </section>

        <aside className="card h-fit px-5 py-5 lg:sticky lg:top-4">
          <h2 className="font-serif text-lg font-semibold text-forest">Moderation history</h2>
          <ol className="mt-3 max-h-[70vh] space-y-3 overflow-auto font-sans text-xs text-ink/70">
            {activity.length === 0 && <li>No activity yet.</li>}
            {activity.map((h) => (
              <li key={h.history_id} className="border-b border-dashed border-[#EADBBB] pb-2">
                <strong className="text-forest">{h.action}</strong>
                {h.recipient_name ? ` · ${h.recipient_name}` : ""}
                {h.from_status && h.to_status && h.from_status !== h.to_status ? ` (${h.from_status} → ${h.to_status})` : ""}
                <div className="text-ink/50">
                  {h.admin_username ?? "system"} · {fmt(h.created_at)}
                </div>
                {h.note && <div className="italic text-ink/50">“{h.note}”</div>}
              </li>
            ))}
          </ol>
        </aside>
      </div>

      {toast && (
        <div className="fade-in fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-forest px-5 py-3 font-sans text-sm font-semibold text-cream shadow-card" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
