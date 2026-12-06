import { ImageResponse } from "next/og";
import { isValidSlug, prettifySlug } from "@/lib/names";
import type { OrnamentColor } from "@/lib/ornaments";
import { getTree } from "@/lib/public-data";
import { treeSvgDataUri } from "@/lib/tree-svg";

export const dynamic = "force-dynamic";

/**
 * GET /api/story/:slug?type=ask|tree
 * A 1080×1920 image made for Instagram Stories. It leaves a clear spot
 * where the person places Instagram's Link sticker.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const url = new URL(req.url);
  const type = url.searchParams.get("type") === "tree" ? "tree" : "ask";
  const origin = url.origin;

  let name = prettifySlug(slug);
  let ornaments: { color: OrnamentColor }[] = [];
  if (isValidSlug(slug)) {
    try {
      const lookup = await getTree(slug);
      if (lookup.kind === "tree") {
        name = lookup.tree.name;
        ornaments = lookup.tree.ornaments;
      }
    } catch {
      /* plain card */
    }
  }
  const count = ornaments.length;
  const first = name.split(" ")[0];
  const showTree = type === "tree" && count > 0;

  const headline = showTree ? `${count} ${count === 1 ? "person" : "people"} hung a letter on my Christmas tree` : "Send me an anonymous Christmas letter";
  const sub = showTree ? "Add one more? It's anonymous." : `Hang a little gratitude on ${first}'s tree.`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          background: "linear-gradient(180deg, #1F4D3A 0%, #143528 55%, #0E261D 100%)",
          color: "#FBF6EC",
          padding: "110px 80px 0",
          fontFamily: "sans-serif",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${origin}/csc-soc-logo.png`} width={150} height={150} alt="" />
        <div style={{ display: "flex", marginTop: 26, fontSize: 30, letterSpacing: 8, color: "#E6CD94", textTransform: "uppercase", fontWeight: 700 }}>
          Project: Unsent Letters
        </div>

        <div style={{ display: "flex", marginTop: 60, fontSize: 40, color: "#FBF6EC", opacity: 0.85 }}>for {name}</div>
        <div
          style={{
            display: "flex",
            textAlign: "center",
            justifyContent: "center",
            marginTop: 18,
            fontSize: headline.length > 40 ? 78 : 92,
            lineHeight: 1.08,
            fontWeight: 800,
            fontStyle: "italic",
            maxWidth: 900,
          }}
        >
          {headline}
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 38, color: "#E6CD94" }}>{sub}</div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={treeSvgDataUri(showTree ? ornaments : [])} width={600} height={780} alt="" style={{ marginTop: 40 }} />

        {/* spot for the Instagram link sticker */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginTop: 20,
            width: 640,
            height: 130,
            borderRadius: 70,
            border: "5px dashed rgba(251,246,236,.55)",
            fontSize: 38,
            color: "rgba(251,246,236,.85)",
            fontWeight: 700,
          }}
        >
          tap the link here
        </div>
      </div>
    ),
    { width: 1080, height: 1920, headers: { "Cache-Control": "public, max-age=60" } },
  );
}
