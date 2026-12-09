import { ImageResponse } from "next/og";
import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, UUID_RE } from "@/lib/http";
import { HAND, SANS, SERIF, ogFonts } from "@/lib/og-fonts";
import { ORNAMENT_ART, ornamentSrc, safeType } from "@/lib/ornaments";
import { POST_SIZE, TEXT_BOX, layoutPost, postFileName } from "@/lib/post-layout";

export const dynamic = "force-dynamic";

const SNOW = [
  [40, 30, 5], [300, 18, 4], [720, 26, 5], [1030, 40, 6], [22, 520, 4], [1050, 600, 5], [30, 1000, 5], [1045, 990, 4],
] as const;

function Heart({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ marginLeft: 8, marginTop: size * 0.15 }}>
      <path
        d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * GET /api/admin/letters/:id/post?page=1
 * A 1080×1080 image of one letter, in the same style as the "All letters" cards,
 * for posting on the council's Facebook page. Long letters are split into pages
 * (a carousel); the page count comes from lib/post-layout so the dashboard agrees.
 * Admins only. Works for every letter, old or new.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(req);
    if (admin instanceof Response) return admin;
    const { id } = await params;
    if (!UUID_RE.test(id)) return error("Letter not found.", 404);

    const { data, error: err } = await db()
      .from("letters")
      .select("letter_content, signoff_name, ornament_type, recipients(recipient_name)")
      .eq("letter_id", id)
      .maybeSingle();
    if (err) return error(err.message, 500);
    if (!data) return error("Letter not found.", 404);

    const row = data as unknown as {
      letter_content: string;
      signoff_name: string | null;
      ornament_type: string;
      recipients: { recipient_name: string } | { recipient_name: string }[] | null;
    };
    const rec = Array.isArray(row.recipients) ? row.recipients[0] : row.recipients;
    const recipient = rec?.recipient_name ?? "you";

    const url = new URL(req.url);
    const origin = url.origin;
    const layout = layoutPost(row.letter_content ?? "");
    const total = layout.pages.length;
    const page = Math.min(total, Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1));
    const isLast = page === total;
    const body = layout.pages[page - 1];

    const dear = `Dear ${recipient},`;
    const dearSize = Math.max(40, Math.min(66, Math.floor(700 / (dear.length * 0.42))));
    const signoff = row.signoff_name?.trim() || "someone who wanted you to know";
    const signSize = Math.max(32, Math.min(44, Math.floor(760 / (signoff.length * 0.42 + 2))));
    const type = safeType(row.ornament_type);
    const ornament = `${origin}${ornamentSrc(type)}`;
    const ornW = Math.round((ORNAMENT_ART[type].w / ORNAMENT_ART[type].h) * 110);
    const download = url.searchParams.get("download") === "1";

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            position: "relative",
            background: "#143528",
            fontFamily: SANS,
          }}
        >
          {/* Kitt's lights photo, dimmed like the website */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${origin}/art/bg/lights.jpg`} width={POST_SIZE} height={POST_SIZE} alt="" style={{ position: "absolute", left: 0, top: 0, width: POST_SIZE, height: POST_SIZE, objectFit: "cover" }} />
          <div style={{ position: "absolute", left: 0, top: 0, width: POST_SIZE, height: POST_SIZE, display: "flex", background: "rgba(14,38,29,0.78)" }} />
          {SNOW.map(([x, y, r], i) => (
            <div key={i} style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: r, background: "rgba(255,255,255,.7)" }} />
          ))}

          {/* the letter card */}
          <div
            style={{
              position: "absolute",
              left: 60,
              top: 60,
              width: 960,
              height: 870,
              display: "flex",
              flexDirection: "column",
              borderRadius: 34,
              background: "linear-gradient(160deg, #FFFAF0 0%, #FBF3E4 60%, #F5EAD6 100%)",
              border: "2px solid #E6D6B5",
              boxShadow: "0 30px 60px rgba(0,0,0,.35)",
              overflow: "hidden",
              padding: "58px 70px 44px",
            }}
          >
            {/* striped airmail edge */}
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: 960,
                height: 12,
                display: "flex",
                backgroundImage: "repeating-linear-gradient(90deg, #C94B4B 0px, #C94B4B 28px, #FFFAF0 28px, #FFFAF0 40px, #4E8A6B 40px, #4E8A6B 68px, #FFFAF0 68px, #FFFAF0 80px)",
              }}
            />
            {/* ornament hanging from the top edge */}
            <div style={{ position: "absolute", right: 70, top: 12, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ width: 2, height: 26, background: "#8E6E2E", display: "flex" }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ornament} width={ornW} height={110} alt="" style={{ width: ornW, height: 110, marginTop: -6 }} />
            </div>

            <div style={{ display: "flex", fontFamily: HAND, fontWeight: 600, fontSize: dearSize, color: "#1F4D3A", lineHeight: 1.1, paddingRight: 120 }}>
              {dear}
            </div>

            <div
              style={{
                marginTop: 30,
                width: TEXT_BOX.w,
                height: TEXT_BOX.h,
                display: "flex",
                alignItems: total === 1 ? "center" : "flex-start", // short letters sit in the middle of the card
                fontFamily: HAND,
                fontSize: layout.fontSize,
                lineHeight: layout.lineHeight,
                color: "#2B2420",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
              }}
            >
              {body}
            </div>

            <div style={{ marginTop: 22, display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
              {isLast ? (
                <div style={{ display: "flex", alignItems: "center", fontFamily: HAND, fontSize: signSize, color: "#B3282D" }}>
                  — {signoff}
                  <Heart size={Math.round(signSize * 0.7)} color="#B3282D" />
                </div>
              ) : (
                <div style={{ display: "flex", fontFamily: SANS, fontWeight: 700, fontSize: 24, color: "rgba(43,36,32,.5)", letterSpacing: 1 }}>
                  continued on the next slide →
                </div>
              )}
            </div>
          </div>

          {/* footer: project name, page number */}
          <div
            style={{
              position: "absolute",
              left: 70,
              right: 70,
              bottom: 40,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              color: "#FBF6EC",
            }}
          >
            <div style={{ display: "flex", fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, fontSize: 30 }}>Project: Unsent Letters</div>
            {total > 1 && (
              <div style={{ display: "flex", fontFamily: SANS, fontWeight: 700, fontSize: 24, padding: "6px 18px", borderRadius: 999, background: "rgba(251,246,236,.16)" }}>
                {page} / {total}
              </div>
            )}
          </div>
        </div>
      ),
      {
        width: POST_SIZE,
        height: POST_SIZE,
        fonts: await ogFonts(),
        emoji: "twemoji",
        headers: {
          "Cache-Control": "private, no-store",
          "X-Post-Pages": String(total),
          ...(download ? { "Content-Disposition": `attachment; filename="${postFileName(recipient, id, page, total)}"` } : {}),
        },
      },
    );
  } catch (e) {
    return error((e as Error).message || "Could not make the image.", 500);
  }
}
