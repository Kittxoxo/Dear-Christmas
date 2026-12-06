import { ImageResponse } from "next/og";

export const alt = "Project: Unsent Letters — Hang a little gratitude on someone's tree";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "linear-gradient(180deg,#1F4D3A 0%,#0E261D 100%)", color: "#FBF6EC", fontFamily: "serif" }}>
        <div style={{ fontSize: 28, letterSpacing: 6, color: "#E6CD94", textTransform: "uppercase" }}>HAU School of Computing · CSC-SOC</div>
        <div style={{ fontSize: 130, fontStyle: "italic", fontWeight: 700, marginTop: 20 }}>Project: Unsent Letters</div>
        <div style={{ fontSize: 44, marginTop: 20, color: "#E6CD94" }}>Hang a little gratitude on someone&apos;s tree.</div>
      </div>
    ),
    size,
  );
}
