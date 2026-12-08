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
  const device = (url.searchParams.get("device") ?? "").toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6);
  const needInner = !!(sender || device);
  const page = Math.max(0, Math.min(200, Number(url.searchParams.get("page") ?? 0) || 0));
  const pageSize = 30;

  let query = db()
    .from("letters")
    .select(
      `letter_id, letter_category, letter_content, signoff_name, submission_date, moderation_status, ornament_type, ornament_color, ornament_seed, flags, moderation_note, reviewed_at, approved_at, recipients!inner(recipient_id, recipient_name, slug, normalized_name), ${needInner ? "sender_records!inner(sender_tag, device_tag)" : "sender_records(sender_tag, device_tag)"}`,
      { count: "exact" },
    )
    .order("submission_date", { ascending: status === "pending" })
    .range(page * pageSize, page * pageSize + pageSize - 1);

  if (status !== "all") query = query.eq("moderation_status", status);
  if (q) query = query.like("recipients.normalized_name", `%${q}%`);
  if (flagged) query = query.neq("flags", "{}");
  if (sender) query = query.eq("sender_records.sender_tag", sender);
  if (device) query = query.eq("sender_records.device_tag", device);

  const { data, error: err, count } = await query;
  if (err) {
    // Sender tables not created yet (migration 002 not run): fall back to the plain list.
    if (/sender_records|device_tag/.test(err.message)) return json({ letters: [], total: 0, page, pageSize, needsMigration: true });
    return error(err.message, 500);
  }

  // Attach sender tag, how many letters that sender wrote, and whether they're blocked.
  type Rec = { sender_tag: string; device_tag: string | null };
  type Row = Record<string, unknown> & { sender_records?: Rec | Rec[] | null };
  const rows = (data ?? []) as Row[];
  const recOf = (r: Row) => (Array.isArray(r.sender_records) ? r.sender_records[0] : r.sender_records) ?? null;
  const tagOf = (r: Row) => recOf(r)?.sender_tag ?? null;
  const devOf = (r: Row) => recOf(r)?.device_tag ?? null;
  const devices = Array.from(new Set(rows.map(devOf).filter((t): t is string => !!t)));
  const tags = Array.from(new Set(rows.map(tagOf).filter((t): t is string => !!t)));
  const counts = new Map<string, number>();
  const devCounts = new Map<string, number>();
  const blocked = new Set<string>();
  if (tags.length) {
    const [{ data: recs }, { data: devRecs }, { data: blocks }] = await Promise.all([
      db().from("sender_records").select("sender_tag").in("sender_tag", tags),
      devices.length ? db().from("sender_records").select("device_tag").in("device_tag", devices) : Promise.resolve({ data: [] }),
      db().from("blocked_senders").select("sender_tag").in("sender_tag", [...tags, ...devices]),
    ]);
    for (const r of (recs ?? []) as { sender_tag: string }[]) counts.set(r.sender_tag, (counts.get(r.sender_tag) ?? 0) + 1);
    for (const r of (devRecs ?? []) as { device_tag: string }[]) devCounts.set(r.device_tag, (devCounts.get(r.device_tag) ?? 0) + 1);
    for (const b of (blocks ?? []) as { sender_tag: string }[]) blocked.add(b.sender_tag);
  }
  const letters = rows.map((r) => {
    const tag = tagOf(r);
    const dev = devOf(r);
    const { sender_records: _omit, ...rest } = r;
    void _omit;
    return {
      ...rest,
      sender: tag
        ? {
            tag,
            count: counts.get(tag) ?? 1,
            blocked: blocked.has(tag) || (!!dev && blocked.has(dev)),
            device: dev ? { tag: dev, count: devCounts.get(dev) ?? 1 } : null,
          }
        : null,
    };
  });
  return json({ letters, total: count ?? 0, page, pageSize });
});
