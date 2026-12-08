import { ImageResponse } from "next/og";

export const dynamic = "force-dynamic";

const SNOW = [
  [90, 380, 7], [980, 300, 6], [160, 760, 5], [1000, 1120, 8], [70, 1180, 6], [1010, 1240, 5],
  [230, 1500, 6], [860, 1560, 7], [520, 560, 4], [1000, 980, 4], [110, 980, 4], [960, 1860, 5],
] as const;

/**
 * GET /api/story — the general 1080×1920 Instagram Story image for the project.
 * The empty space at the bottom is where people put Instagram's Link sticker.
 */
export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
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
          background: "linear-gradient(180deg, #1F4D3A 0%, #143528 55%, #0E261D 100%)",
          color: "#FBF6EC",
          padding: "120px 70px 0",
          fontFamily: "sans-serif",
        }}
      >
        {/* Kitt's lights photo, dimmed like the homepage so the text stays readable */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${origin}/art/bg/lights.jpg`} width={1080} height={1920} alt="" style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover" }} />
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 1080,
            height: 1920,
            display: "flex",
            background: "linear-gradient(180deg, rgba(14,38,29,0.80) 0%, rgba(14,38,29,0.74) 50%, rgba(14,38,29,0.88) 100%)",
          }}
        />
        {SNOW.map(([x, y, r], i) => (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: r, background: "rgba(255,255,255,.75)" }} />
        ))}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${origin}/csc-soc-logo.png`} width={160} height={160} alt="" />
        <div style={{ display: "flex", marginTop: 28, fontSize: 30, letterSpacing: 9, color: "#F7B267", fontWeight: 700 }}>PROJECT: UNSENT LETTERS</div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 70, fontSize: 96, lineHeight: 1.05, fontWeight: 800 }}>
          <div style={{ display: "flex" }}>Decorate someone&apos;s</div>
          <div style={{ display: "flex" }}>Christmas tree</div>
          <div style={{ display: "flex", color: "#F08A2C" }}>with letters</div>
        </div>
        <div style={{ display: "flex", width: 140, height: 8, borderRadius: 4, background: "#FFFFFF", marginTop: 40 }} />
        <div style={{ display: "flex", textAlign: "center", justifyContent: "center", marginTop: 36, fontSize: 40, lineHeight: 1.35, color: "#FBF6EC", opacity: 0.9, maxWidth: 860 }}>
          Send anonymous Christmas letters to anyone in the School of Computing this Christmas.
        </div>

        <div style={{ display: "flex", position: "relative", marginTop: 24, width: 700, height: 700, alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 700,
              height: 700,
              borderRadius: 350,
              background: "radial-gradient(circle, rgba(255,231,176,.45) 0%, rgba(255,231,176,.12) 45%, rgba(255,231,176,0) 70%)",
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${origin}/art/bg/snoopy-tree.png`} width={510} height={600} alt="" />
        </div>

        {/* empty spot for Instagram's Link sticker (no text on purpose) */}
        <div
          style={{
            display: "flex",
            marginTop: 10,
            width: 620,
            height: 130,
            borderRadius: 70,
            border: "5px dashed rgba(247,178,103,.85)",
            background: "rgba(255,255,255,.06)",
          }}
        />
      </div>
    ),
    { width: 1080, height: 1920, headers: { "Cache-Control": "public, max-age=300" } },
  );
}
