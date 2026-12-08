import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, json, readJson, safe, UUID_RE } from "@/lib/http";
import { decrypt, describeDevice } from "@/lib/sender";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/letters/:id/reveal { reason }
 * Opens the encrypted network record for ONE letter. A written reason is required
 * and every reveal is saved in the moderation history.
 */
export const POST = safe(async function postHandler(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(req, { mutating: true });
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!UUID_RE.test(id)) return error("Letter not found.", 404);

  const body = await readJson<{ reason?: unknown }>(req);
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 500) : "";
  if (reason.length < 10) return error("Please write a short reason (at least 10 characters). It is saved in the history.");

  const { data: rec, error: err } = await db()
    .from("sender_records")
    .select("*")
    .eq("letter_id", id)
    .maybeSingle();
  if (err) return error(err.message, 500);
  if (!rec) return error("No network record for this letter. It may be older than 45 days, or from before this feature was added.", 404);

  const { data: letter } = await db().from("letters").select("recipients(recipient_name)").eq("letter_id", id).maybeSingle();
  const recipientName = (letter as { recipients?: { recipient_name?: string } | null } | null)?.recipients?.recipient_name ?? null;

  await db().from("moderation_history").insert({
    letter_id: id,
    recipient_name: recipientName,
    admin_id: admin.id,
    admin_username: admin.username,
    action: "reveal",
    note: `Viewed network record of sender #${rec.sender_tag}. Reason: ${reason}`,
  });

  const ua = decrypt(rec.ua_encrypted);
  return json({
    tag: rec.sender_tag,
    ip: decrypt(rec.ip_encrypted) ?? "unavailable",
    device: describeDevice(ua),
    location: decrypt((rec as { location_encrypted?: string | null }).location_encrypted ?? null) ?? "Not recorded",
    userAgent: ua ?? "unavailable",
    recordedAt: rec.created_at,
  });
});
