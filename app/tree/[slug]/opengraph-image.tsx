import { ImageResponse } from "next/og";
import { SHARE_MESSAGE, siteUrl } from "@/lib/constants";
import { isValidSlug, prettifySlug } from "@/lib/names";
import { SANS, SERIF, ogFonts } from "@/lib/og-fonts";
import { getTree } from "@/lib/public-data";

export const alt = "A Christmas tree on Project: Unsent Letters";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

/** Link preview for a person's tree, built from Kitt's art. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await Promise.resolve(params);
  const base = siteUrl();
  let name = prettifySlug(slug);
  let count = 0;
  if (isValidSlug(slug)) {
    try {
      const lookup = await getTree(slug);
      if (lookup.kind === "tree") {
        name = lookup.tree.name;
        count = lookup.tree.ornaments.length;
      }
    } catch {
      /* plain card */
    }
  }

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#143528", color: "#FBF6EC", fontFamily: SANS }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${base}/art/bg/lights.jpg`} width={1200} height={630} alt="" style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, objectFit: "cover" }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, display: "flex", background: "linear-gradient(90deg, rgba(14,38,29,0.9) 0%, rgba(14,38,29,0.74) 60%, rgba(14,38,29,0.6) 100%)" }} />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 70px", width: 740 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${base}/art/bg/wordmark.png`} width={330} height={114} alt="" style={{ transform: "rotate(-2deg)" }} />
          <div style={{ display: "flex", marginTop: 30, fontSize: 30, color: "#E6CD94" }}>A Christmas tree for</div>
          <div style={{ display: "flex", marginTop: 4, fontSize: name.length > 16 ? 74 : 96, fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, lineHeight: 1.05 }}>{name}</div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 32, fontWeight: 700, color: "#F7B267" }}>
            {count > 0 ? SHARE_MESSAGE : "This tree is waiting for its first ornament."}
          </div>
          {count > 0 && (
            <div style={{ display: "flex", marginTop: 10, fontSize: 26, opacity: 0.85 }}>
              {count} anonymous letter{count === 1 ? "" : "s"} hanging on the tree
            </div>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 460, position: "relative" }}>
          <div style={{ position: "absolute", left: 30, top: 95, width: 420, height: 420, borderRadius: 210, display: "flex", background: "radial-gradient(circle, rgba(255,231,176,.45) 0%, rgba(255,231,176,.1) 50%, rgba(255,231,176,0) 70%)" }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${base}/art/bg/snoopy-tree.png`} width={390} height={458} alt="" />
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
