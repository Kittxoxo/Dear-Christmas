import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, json, safe } from "@/lib/http";
import { normalizeName } from "@/lib/names";

export const dynamic = "force-dynamic";

const STATUSES = ["pending", "approved", "rejected", "archived", "all"] as const;

/** GET /api/admin/letters?status=pending&q=alex&flagged=1&page=0 */
export const GET = safe(async function getHandler(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;

  const url = new URL(req.url);
  const status = (url.searchParams.get("status") ?? "pending") as (typeof STATUSES)[number];
  if (!STATUSES.includes(status)) return error("Unknown status filter.");
  const q = normalizeName(url.searchParams.get("q") ?? "").slice(0, 40);
  const flagged = url.searchParams.get("flagged") === "1";
  const sender = (url.searchParams.get("sender") ?? "").toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6);
  const page = Math.max(0, Math.min(200, Number(url.searchParams.get("page") ?? 0) || 0));
  const pageSize = 30;

  let query = db()
    .from("letters")
    .select(
      `letter_id, letter_category, letter_content, submission_date, moderation_status, ornament_type, ornament_color, ornament_seed, flags, moderation_note, reviewed_at, approved_at, recipients!inner(recipient_id, recipient_name, slug, normalized_name), ${sender ? "sender_records!inner(sender_tag)" : "sender_records(sender_tag)"}`,
      { count: "exact" },
    )
    .order("submission_date", { ascending: status === "pending" })
    .range(page * pageSize, page * pageSize + pageSize - 1);

  if (status !== "all") query = query.eq("moderation_status", status);
  if (q) query = query.like("recipients.normalized_name", `%${q}%`);
  if (flagged) query = query.neq("flags", "{}");
  if (sender) query = query.eq("sender_records.sender_tag", sender);

  const { data, error: err, count } = await query;
  if (err) {
    // Sender tables not created yet (migration 002 not run): fall back to the plain list.
    if (/sender_records/.test(err.message)) return json({ letters: [], total: 0, page, pageSize, needsMigration: true });
    return error(err.message, 500);
  }

  // Attach sender tag, how many letters that sender wrote, and whether they're blocked.
  type Row = Record<string, unknown> & { sender_records?: { sender_tag: string } | { sender_tag: string }[] | null };
  const rows = (data ?? []) as Row[];
  const tagOf = (r: Row) => {
    const s = Array.isArray(r.sender_records) ? r.sender_records[0] : r.sender_records;
    return s?.sender_tag ?? null;
  };
  const tags = Array.from(new Set(rows.map(tagOf).filter((t): t is string => !!t)));
  const counts = new Map<string, number>();
  const blocked = new Set<string>();
  if (tags.length) {
    const [{ data: recs }, { data: blocks }] = await Promise.all([
      db().from("sender_records").select("sender_tag").in("sender_tag", tags),
      db().from("blocked_senders").select("sender_tag").in("sender_tag", tags),
    ]);
    for (const r of (recs ?? []) as { sender_tag: string }[]) counts.set(r.sender_tag, (counts.get(r.sender_tag) ?? 0) + 1);
    for (const b of (blocks ?? []) as { sender_tag: string }[]) blocked.add(b.sender_tag);
  }
  const letters = rows.map((r) => {
    const tag = tagOf(r);
    const { sender_records: _omit, ...rest } = r;
    void _omit;
    return { ...rest, sender: tag ? { tag, count: counts.get(tag) ?? 1, blocked: blocked.has(tag) } : null };
  });
  return json({ letters, total: count ?? 0, page, pageSize });
});
