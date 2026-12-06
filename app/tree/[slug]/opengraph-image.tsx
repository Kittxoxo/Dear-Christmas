import { ImageResponse } from "next/og";
import { SHARE_MESSAGE } from "@/lib/constants";
import { isValidSlug, prettifySlug } from "@/lib/names";
import { ORNAMENT_COLORS } from "@/lib/ornaments";
import { getTree } from "@/lib/public-data";
import { slotFor } from "@/lib/treeLayout";

export const alt = "A Christmas tree on Project: Unsent Letters";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await Promise.resolve(params);
  let name = prettifySlug(slug);
  let ornaments: { color: keyof typeof ORNAMENT_COLORS }[] = [];
  if (isValidSlug(slug)) {
    try {
      const lookup = await getTree(slug);
      if (lookup.kind === "tree") {
        name = lookup.tree.name;
        ornaments = lookup.tree.ornaments;
      }
    } catch {
      /* fall back to a plain card */
    }
  }
  const count = ornaments.length;
  const shown = ornaments.slice(0, 60);

  const tree = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520" width="400" height="520">
      <ellipse cx="200" cy="474" rx="188" ry="22" fill="#fff"/>
      <rect x="184" y="436" width="32" height="38" fill="#6B4226"/>
      <polygon points="200,240 378,450 22,450" fill="#1E4A36"/>
      <polygon points="200,170 346,356 54,356" fill="#2A6147"/>
      <polygon points="200,108 312,268 88,268" fill="#2F6B4F"/>
      <polygon points="200,60 274,186 126,186" fill="#3C7C5B"/>
      ${shown
        .map((o, i) => {
          const s = slotFor(i);
          const c = ORNAMENT_COLORS[o.color] ?? ORNAMENT_COLORS.gold;
          return `<circle cx="${s.x}" cy="${s.y}" r="12" fill="${c.base}" stroke="${c.dark}" stroke-width="1"/><circle cx="${s.x - 4}" cy="${s.y - 4}" r="3.5" fill="#fff" opacity=".45"/>`;
        })
        .join("")}
      <polygon points="200,30 207,46 224,46 210,56 215,73 200,63 185,73 190,56 176,46 193,46" fill="${count > 0 ? "#E6C77F" : "#F4EBD8"}"/>
    </svg>`;
  const treeUri = `data:image/svg+xml;base64,${Buffer.from(tree).toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "linear-gradient(180deg,#1F4D3A 0%,#0E261D 100%)", color: "#FBF6EC", fontFamily: "serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 80px", width: 720 }}>
          <div style={{ fontSize: 26, letterSpacing: 6, color: "#E6CD94", textTransform: "uppercase" }}>Project: Unsent Letters · HAU CSC-SOC</div>
          <div style={{ fontSize: 34, marginTop: 28, color: "#FBF6EC", opacity: 0.85 }}>A Christmas tree for</div>
          <div style={{ fontSize: name.length > 18 ? 76 : 104, fontStyle: "italic", fontWeight: 700, lineHeight: 1.02, marginTop: 6 }}>{name}</div>
          <div style={{ fontSize: 36, marginTop: 28, color: "#E6CD94" }}>{count > 0 ? SHARE_MESSAGE : "This tree is waiting for its first ornament."}</div>
          {count > 0 && (
            <div style={{ fontSize: 28, marginTop: 18, opacity: 0.8 }}>
              {count} anonymous letter{count === 1 ? "" : "s"} hanging on the tree
            </div>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 480 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={treeUri} width={400} height={520} alt="" />
        </div>
      </div>
    ),
    size,
  );
}
