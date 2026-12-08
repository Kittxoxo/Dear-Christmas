import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

type Row = {
  letter_id: string;
  letter_category: string | null;
  letter_content: string;
  signoff_name: string | null;
  submission_date: string;
  moderation_status: string;
  approved_at: string | null;
  reviewed_at: string | null;
  flags: string[] | null;
  moderation_note: string | null;
  recipients: { recipient_name: string; slug: string } | null;
};

function cell(v: unknown): string {
  let s = v === null || v === undefined ? "" : Array.isArray(v) ? v.join("; ") : String(v);
  // Stop spreadsheet formula injection (cells starting with = + - @)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/**
 * GET /api/admin/export — every letter (all statuses) as a CSV backup.
 * Admin only. Contains no sender information, because none is stored.
 */
export const GET = safe(async function getHandler(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;

  const rows: Row[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error: err } = await db()
      .from("letters")
      .select(
        "letter_id, letter_category, letter_content, signoff_name, submission_date, moderation_status, approved_at, reviewed_at, flags, moderation_note, recipients(recipient_name, slug)",
      )
      .order("submission_date", { ascending: true })
      .range(from, from + pageSize - 1);
    if (err) return error(err.message, 500);
    rows.push(...((data ?? []) as unknown as Row[]));
    if (!data || data.length < pageSize) break;
  }

  const header = ["Recipient", "Tree link", "Status", "Category", "Letter", "Signed as", "Submitted", "Approved", "Reviewed", "Auto flags", "Internal note", "Letter ID"];
  const lines = [header.map(cell).join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.recipients?.recipient_name,
        r.recipients ? `/tree/${r.recipients.slug}` : "",
        r.moderation_status,
        r.letter_category,
        r.letter_content,
        r.signoff_name ?? "Anonymous",
        r.submission_date,
        r.approved_at,
        r.reviewed_at,
        r.flags,
        r.moderation_note,
        r.letter_id,
      ]
        .map(cell)
        .join(","),
    );
  }

  const date = new Date().toISOString().slice(0, 10);
  // ﻿ so Excel opens accents and emojis correctly
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="dear-christmas-letters-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
