import { ImageResponse } from "next/og";
import { siteUrl } from "@/lib/constants";
import { SANS, SERIF, ogFonts } from "@/lib/og-fonts";

export const alt = "Project: Unsent Letters — send anonymous Christmas letters to anyone in the School of Computing";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Link preview for the homepage (Messenger, Facebook, etc.), built from Kitt's art. */
export default async function Image() {
  const base = siteUrl();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#143528", color: "#FBF6EC", fontFamily: SANS }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${base}/art/bg/lights.jpg`} width={1200} height={630} alt="" style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, objectFit: "cover" }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, display: "flex", background: "linear-gradient(90deg, rgba(14,38,29,0.88) 0%, rgba(14,38,29,0.72) 60%, rgba(14,38,29,0.6) 100%)" }} />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 70px", width: 720 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${base}/art/bg/wordmark.png`} width={600} height={208} alt="" style={{ transform: "rotate(-2deg)" }} />
          <div style={{ display: "flex", marginTop: 34, fontSize: 46, fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, lineHeight: 1.15 }}>Hang a little gratitude on someone&apos;s tree.</div>
          <div style={{ display: "flex", marginTop: 16, fontSize: 26, color: "#E6CD94", lineHeight: 1.35 }}>
            Send anonymous Christmas letters to anyone in the HAU School of Computing.
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 480, position: "relative" }}>
          <div style={{ position: "absolute", left: 40, top: 95, width: 420, height: 420, borderRadius: 210, display: "flex", background: "radial-gradient(circle, rgba(255,231,176,.45) 0%, rgba(255,231,176,.1) 50%, rgba(255,231,176,0) 70%)" }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${base}/art/bg/snoopy-tree.png`} width={400} height={470} alt="" />
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
