"use client";

import { layoutPost, postFileName } from "@/lib/post-layout";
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
  signoff_name: string | null;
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
  const [more, setMore] = useState(false);
  const [showPost, setShowPost] = useState(false);
  const postPages = layoutPost(letter.letter_content).pages.length;
  const postUrl = (page: number, download = false) => `/api/admin/letters/${letter.letter_id}/post?page=${page}${download ? "&download=1" : ""}`;
  const downloadAllPages = async () => {
    for (let p = 1; p <= postPages; p++) {
      const a = document.createElement("a");
      a.href = postUrl(p, true);
      a.download = postFileName(letter.recipients.recipient_name, letter.letter_id, p, postPages);
      document.body.appendChild(a);
      a.click();
      a.remove();
      await new Promise((r) => setTimeout(r, 900));
    }
  };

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
    <li className={`card overflow-hidden border-l-[6px] ${s === "pending" ? (letter.flags.length ? "border-l-berry" : "border-l-gold") : s === "approved" ? "border-l-forest" : "border-l-ink/20"}`}>
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <OrnamentIcon type={safeType(letter.ornament_type)} color={safeColor(letter.ornament_color)} seed={letter.ornament_seed} size={36} />
            <div className="min-w-0">
              <p className="font-sans text-xs text-ink/50">
                To{" "}
                <Link href={`/tree/${letter.recipients.slug}`} target="_blank" className="font-serif text-lg font-semibold text-forest hover:underline">
                  {letter.recipients.recipient_name}
                </Link>
              </p>
              <p className="font-sans text-xs text-ink/50">
                Sent {fmt(letter.submission_date)}
                {letter.reviewed_at ? ` · Reviewed ${fmt(letter.reviewed_at)}` : ""}
              </p>
            </div>
          </div>
          <span className={`rounded-full px-2.5 py-1 font-sans text-[11px] font-bold uppercase tracking-wider ${STATUS_STYLE[s]}`}>{s}</span>
        </div>

        {(letter.flags.length > 0 || letter.sender) && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 font-sans">
            {letter.flags.map((f) => (
              <span key={f} className="rounded-full bg-berry px-2.5 py-0.5 text-xs font-bold text-cream">
                ⚠ {FLAG_LABELS[f] ?? f}
              </span>
            ))}
            {letter.sender && (
              <button
                type="button"
                onClick={() => onFilterSender(letter.sender!.tag)}
                title="Show every letter from this sender"
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${letter.sender.blocked ? "bg-ink text-cream" : "bg-forest/10 text-forest hover:bg-forest/20"}`}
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
                className="rounded-full bg-gold/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-gold-deep hover:bg-gold/30"
              >
                Device #{letter.sender.device.tag}
                {letter.sender.device.count > 1 ? ` · ${letter.sender.device.count} letters` : ""}
              </button>
            )}
          </div>
        )}

        <div className="paper mt-3 rounded-2xl border border-[#EADBBB] px-4 py-3">
          <Highlighted text={letter.letter_content} />
          <p className="mt-2 text-right font-hand text-xl text-berry">— {letter.signoff_name ?? "anonymous"}</p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {s !== "approved" && (
            <button disabled={busy} onClick={() => act("approve")} className={`${btn} bg-forest px-5 text-cream hover:bg-forest-deep`}>
              ✓ Approve
            </button>
          )}
          {s !== "rejected" && (
            <button disabled={busy} onClick={() => act("reject")} className={`${btn} bg-berry px-5 text-cream hover:bg-berry-deep`}>
              ✕ Reject
            </button>
          )}
          {s === "approved" && (
            <button disabled={busy} onClick={() => act("archive")} className={`${btn} border border-ink/20 text-ink/80 hover:bg-ink/5`}>
              Remove from tree
            </button>
          )}
          {s !== "pending" && (
            <button disabled={busy} onClick={() => act("restore")} className={`${btn} border border-ink/20 text-ink/80 hover:bg-ink/5`}>
              ↺ Back to pending
            </button>
          )}
          <button type="button" onClick={() => setShowPost((v) => !v)} className={`${btn} ml-auto border border-forest/25 text-forest hover:bg-forest/5`} aria-expanded={showPost}>
            {showPost ? "Hide post" : `Post image${postPages > 1 ? ` (${postPages})` : ""}`}
          </button>
          <button type="button" onClick={() => setMore((m) => !m)} className={`${btn} text-ink/60 hover:bg-ink/5`} aria-expanded={more}>
            {more ? "Less ▴" : "More ▾"}
          </button>
        </div>

        {err && <p className="mt-2 font-sans text-sm font-semibold text-berry">{err}</p>}

        {showPost && (
          <div className="fade-in mt-3 rounded-2xl bg-ink/[0.03] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-sans text-sm text-ink/70">
                {postPages > 1 ? `${postPages} square pages (post them together as one carousel).` : "One square image, ready for Facebook."}
              </p>
              <button type="button" onClick={downloadAllPages} className={`${btn} bg-forest text-cream hover:bg-forest-deep`}>
                ⬇ Download{postPages > 1 ? ` all ${postPages}` : ""}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Array.from({ length: postPages }, (_, i) => i + 1).map((p) => (
                <a
                  key={p}
                  href={postUrl(p, true)}
                  download={postFileName(letter.recipients.recipient_name, letter.letter_id, p, postPages)}
                  className="group block overflow-hidden rounded-xl border border-ink/10 bg-white"
                  title={`Download page ${p}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={postUrl(p)} alt={`Post page ${p}`} loading="lazy" className="aspect-square w-full bg-forest/10 object-cover" />
                  <span className="block px-2 py-1 text-center font-sans text-xs font-bold text-forest group-hover:underline">
                    {postPages > 1 ? `Page ${p} ⬇` : "Download ⬇"}
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}

        {more && (
          <div className="fade-in mt-3 rounded-2xl bg-ink/[0.03] p-3">
            <div className="flex gap-2">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Internal moderation note</span>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 1000))}
                  placeholder="Internal note (only admins see this)"
                  className="field py-2 text-sm"
                />
              </label>
              <button disabled={busy || note === (letter.moderation_note ?? "")} onClick={() => act("note")} className={`${btn} shrink-0 bg-white text-forest hover:bg-forest/5`}>
                Save note
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {s !== "archived" && s !== "approved" && (
                <button disabled={busy} onClick={() => act("archive")} className={`${btn} text-ink/70 hover:bg-white`}>
                  Archive
                </button>
              )}
              {letter.sender && (
                <>
                  <button disabled={busy} onClick={toggleBlock} className={`${btn} text-ink/70 hover:bg-white`}>
                    {letter.sender.blocked ? "Unblock sender" : "Block sender"}
                  </button>
                  <button disabled={busy} onClick={revealSender} className={`${btn} text-ink/70 hover:bg-white`} title="Only for threats or serious harm. Logged.">
                    Network info
                  </button>
                </>
              )}
              <button onClick={toggleHistory} className={`${btn} text-ink/70 hover:bg-white`}>
                {history ? "Hide history" : "History"}
              </button>
              <button disabled={busy} onClick={remove} className={`${btn} ml-auto text-berry hover:bg-berry/10`}>
                Delete permanently
              </button>
            </div>
          </div>
        )}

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

  const counts: Record<Status, number | undefined> = {
    pending: stats?.pending,
    approved: stats?.approved,
    rejected: stats?.rejected,
    archived: stats?.archived,
    all: stats?.total,
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold italic text-forest sm:text-4xl">Letters</h1>
          <p className="mt-1 font-sans text-sm text-ink/60">Approve kind letters so they hang on a tree. Nothing goes public until you approve it.</p>
        </div>
        <a href="/api/admin/export" download className="btn-ghost shrink-0 whitespace-nowrap px-4 py-2 text-sm" title="Download every letter as a spreadsheet backup">
          ⬇ Download all (CSV)
        </a>
      </div>

      {stats && (
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => {
              setStatus("pending");
              setFlagged(false);
              setPage(0);
            }}
            className="rounded-3xl bg-forest px-5 py-4 text-left text-cream shadow-card transition hover:-translate-y-0.5"
          >
            <div className="font-serif text-4xl font-semibold tabular-nums">{stats.pending}</div>
            <div className="font-sans text-xs font-bold uppercase tracking-wider text-cream/70">Waiting for review</div>
          </button>
          <button
            type="button"
            onClick={() => {
              setStatus("pending");
              setFlagged(true);
              setPage(0);
            }}
            className={`rounded-3xl px-5 py-4 text-left shadow-card transition hover:-translate-y-0.5 ${stats.flagged_pending > 0 ? "bg-berry text-cream" : "card"}`}
          >
            <div className={`font-serif text-4xl font-semibold tabular-nums ${stats.flagged_pending > 0 ? "" : "text-ink/40"}`}>{stats.flagged_pending}</div>
            <div className={`font-sans text-xs font-bold uppercase tracking-wider ${stats.flagged_pending > 0 ? "text-cream/75" : "text-ink/45"}`}>Flagged, need a closer look</div>
          </button>
          <div className="card px-5 py-4">
            <div className="font-serif text-4xl font-semibold tabular-nums text-forest">{stats.approved}</div>
            <div className="font-sans text-xs font-bold uppercase tracking-wider text-ink/45">
              Ornaments on {stats.trees} tree{stats.trees === 1 ? "" : "s"}
            </div>
          </div>
          <div className="card px-5 py-4">
            <div className="font-serif text-4xl font-semibold tabular-nums text-ink">{stats.today}</div>
            <div className="font-sans text-xs font-bold uppercase tracking-wider text-ink/45">New in the last 24 hours</div>
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="min-w-0">
          <div className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => {
                    setStatus(t.key);
                    setPage(0);
                  }}
                  className={`rounded-full px-3.5 py-1.5 font-sans text-sm font-bold transition ${status === t.key ? "bg-forest text-cream" : "text-forest hover:bg-forest/5"}`}
                >
                  {t.label}
                  {counts[t.key] !== undefined && (
                    <span className={`ml-1.5 rounded-full px-1.5 text-xs ${status === t.key ? "bg-cream/20" : "bg-forest/10"}`}>{counts[t.key]}</span>
                  )}
                </button>
              ))}
            </div>
            <div className="flex flex-1 items-center gap-3">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search recipient…" className="field min-w-0 flex-1 py-2 text-sm" />
              <label className="flex shrink-0 items-center gap-2 font-sans text-sm font-semibold text-berry">
                <input
                  type="checkbox"
                  checked={flagged}
                  onChange={(e) => {
                    setFlagged(e.target.checked);
                    setPage(0);
                  }}
                  className="h-4 w-4 accent-[#B3282D]"
                />
                Flagged
              </label>
            </div>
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
              <li className="card px-6 py-10 text-center font-sans text-ink/60">{status === "pending" ? "All caught up! Every letter has been reviewed." : "No letters here."}</li>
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

        <aside className="card h-fit px-5 py-5 lg:sticky lg:top-24">
          <h2 className="font-serif text-lg font-semibold text-forest">Recent activity</h2>
          <p className="font-sans text-xs text-ink/50">Every approval, rejection, block and network-info view.</p>
          <ol className="mt-3 max-h-[65vh] space-y-3 overflow-auto font-sans text-xs text-ink/70">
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
