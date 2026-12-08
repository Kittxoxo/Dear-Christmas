import { CATEGORIES, LETTER_MAX, LETTER_MIN, type Category } from "@/lib/constants";
import { db } from "@/lib/db";
import { error, json, rateLimit, rateLimitKey, readJson, UUID_RE, safe } from "@/lib/http";
import { flagKinds } from "@/lib/moderation";
import { displayName, normalizeName, slugify, validateRecipientName } from "@/lib/names";
import { assignOrnament } from "@/lib/ornaments";
import { deviceTag, isBlocked, recordSender, senderTag } from "@/lib/sender";

export const dynamic = "force-dynamic";

interface Body {
  recipient?: unknown;
  category?: unknown;
  content?: unknown;
  clientToken?: unknown;
  deviceId?: unknown;
  signoff?: unknown;
  startedAt?: unknown;
  website?: unknown; // honeypot: real people never see or fill this field
}

/**
 * POST /api/letters — anonymous letter submission.
 * The letter is stored as PENDING. It only appears on a tree after a council admin approves it.
 * Nothing about the sender (name, IP, device) is stored with the letter.
 */
export const POST = safe(async function postHandler(req: Request) {
  const body = await readJson<Body>(req);
  if (!body) return error("We couldn't read that letter. Please try again.");

  // Honeypot: pretend everything went fine so bots learn nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return json({ ok: true, pending: true, recipient: { name: "", slug: "" }, ornament: { type: "bauble", color: "gold", seed: 1 } });
  }

  // Validation (mirrors the browser checks)
  const name = validateRecipientName(body.recipient);
  if (!name.ok) return error(name.error);

  const content = typeof body.content === "string" ? body.content.replace(/\r\n/g, "\n").replace(/\n{4,}/g, "\n\n\n").trim() : "";
  if (content.length < LETTER_MIN) return error(`Your letter needs at least ${LETTER_MIN} characters.`);
  if (content.length > LETTER_MAX) return error(`Letters can be up to ${LETTER_MAX} characters.`);

  // Optional sign-off name (blank = anonymous)
  let signoff: string | null = null;
  if (typeof body.signoff === "string" && body.signoff.trim() !== "") {
    const v = validateRecipientName(body.signoff);
    if (!v.ok) return error(v.error.replace("Names", "Your name").replace("The name", "Your name"));
    signoff = v.value;
  }

  let category: Category | null = null;
  if (body.category !== undefined && body.category !== null && body.category !== "") {
    if (typeof body.category !== "string" || !(CATEGORIES as readonly string[]).includes(body.category))
      return error("Please choose one of the listed categories.");
    category = body.category as Category;
  }

  if (typeof body.clientToken !== "string" || !UUID_RE.test(body.clientToken))
    return error("Please refresh the page and try again.");

  if (typeof body.startedAt === "number" && Date.now() - body.startedAt < 3000)
    return error("That was quick! Take a breath and try sending again.", 429);

  // Rate limiting is per DEVICE, so students sharing campus Wi-Fi don't block each other:
  //   each device: 5 letters per 10 minutes, 30 per day
  //   each network (whole campus, a mobile carrier): 150 per 10 minutes, 2000 per day, only to stop floods
  // Devices without a saved ID (private browsing) are counted by network + browser instead.
  const deviceKey = deviceTag(body.deviceId) ?? `nodevice:${senderTag(req)}`;
  const perDevice =
    (await rateLimitKey("letter-device-10m", deviceKey, 600, 5)) && (await rateLimitKey("letter-device-day", deviceKey, 86_400, 30));
  if (!perDevice)
    return error("You've sent a lot of kindness already! Please wait a little before sending another letter.", 429);
  const perNetwork = (await rateLimit(req, "letter-net-10m", 600, 150)) && (await rateLimit(req, "letter-net-day", 86_400, 2000));
  if (!perNetwork) return error("Lots of letters are being sent from your network right now. Please try again in a few minutes.", 429);

  const normalized = normalizeName(name.value);
  const ornament = assignOrnament(category);

  const { data, error: err } = await db().rpc("submit_letter", {
    p_display_name: displayName(name.value),
    p_normalized: normalized,
    p_slug: slugify(normalized),
    p_category: category,
    p_content: content,
    p_ornament_type: ornament.type,
    p_ornament_color: ornament.color,
    p_ornament_seed: ornament.seed,
    p_flags: flagKinds(`${name.value}\n${content}\n${signoff ?? ""}`),
    p_client_token: body.clientToken,
  });

  if (err || !data || !Array.isArray(data) || data.length === 0) {
    console.error("submit_letter failed", err?.message);
    return error("Our elves dropped your letter. Please try again in a moment.", 500);
  }

  const row = data[0] as {
    letter_id: string;
    recipient_name: string;
    slug: string;
    ornament_type: string;
    ornament_color: string;
    ornament_seed: number;
    duplicate: boolean;
  };

  if (signoff && !row.duplicate) {
    await db().from("letters").update({ signoff_name: signoff }).eq("letter_id", row.letter_id);
  }

  // Safety record for the council (anonymous tag + encrypted network info, kept 45 days).
  if (!row.duplicate) {
    const tag = senderTag(req);
    const device = deviceTag(body.deviceId);
    await recordSender(req, row.letter_id, tag, device);
    if (await isBlocked(tag, device)) {
      // Blocked sender: the letter is kept for the council but never published.
      await db()
        .from("letters")
        .update({ moderation_status: "rejected", moderation_note: `Automatically rejected: sender #${tag} is blocked.`, reviewed_at: new Date().toISOString() })
        .eq("letter_id", row.letter_id);
      await db().from("moderation_history").insert({
        letter_id: row.letter_id,
        recipient_name: row.recipient_name,
        action: "reject",
        from_status: "pending",
        to_status: "rejected",
        note: `Automatic: sender #${tag} is blocked`,
      });
    }
  }

  // Note: the letter id is NOT returned, so a sender can't later be linked to an ornament.
  return json({
    ok: true,
    pending: true,
    duplicate: row.duplicate,
    recipient: { name: row.recipient_name, slug: row.slug },
    ornament: { type: row.ornament_type, color: row.ornament_color, seed: row.ornament_seed },
  });
});
