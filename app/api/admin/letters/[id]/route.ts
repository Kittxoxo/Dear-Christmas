import { requireAdmin } from "@/lib/admin-guard";
import { NOTE_MAX } from "@/lib/constants";
import { db } from "@/lib/db";
import { error, json, readJson, UUID_RE, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

const ACTIONS = ["approve", "reject", "archive", "restore", "note"] as const;

/** PATCH { action: approve|reject|archive|restore|note, note?: string } */
export const PATCH = safe(async function patchHandler(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(req, { mutating: true });
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!UUID_RE.test(id)) return error("Letter not found.", 404);

  const body = await readJson<{ action?: unknown; note?: unknown }>(req);
  const action = body?.action as (typeof ACTIONS)[number];
  if (!ACTIONS.includes(action)) return error("Unknown action.");
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, NOTE_MAX) : null;

  const { data, error: err } = await db().rpc("moderate_letter", {
    p_letter: id,
    p_action: action,
    p_admin: admin.id,
    p_note: note,
  });
  if (err) return error(err.message.includes("letter_not_found") ? "Letter not found." : err.message, 400);
  return json({ ok: true, letter: data });
});

/** DELETE { reason?: string } — permanent removal. A record stays in moderation history. */
export const DELETE = safe(async function deleteHandler(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(req, { mutating: true });
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!UUID_RE.test(id)) return error("Letter not found.", 404);
  const body = await readJson<{ reason?: unknown }>(req);
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, NOTE_MAX) : null;

  const { error: err } = await db().rpc("delete_letter", { p_letter: id, p_admin: admin.id, p_reason: reason });
  if (err) return error(err.message, 400);
  return json({ ok: true });
});
