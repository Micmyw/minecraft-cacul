import { ImageResponse } from "next/og";

export const alt = "Minecraft Packed Ice Bricks — Recipes and Silk Touch Guide";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function PackedIceGuideImage() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "66px 80px", background: "#07131f", borderLeft: "18px solid #36d7d9", color: "#f5f7ff", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", color: "#88deff", fontSize: 25, letterSpacing: 3 }}><span>ANVILPILOT</span><span>THE DEEP FREEZE</span></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <span style={{ fontSize: 34, color: "#a5bfd1" }}>MINECRAFT</span>
        <span style={{ fontSize: 82, fontWeight: 700, lineHeight: 1.04 }}>Packed Ice Bricks</span>
        <span style={{ fontSize: 34, color: "#c7d7e2", marginTop: 16 }}>Crafting grids, material calculator &amp; Silk Touch</span>
      </div>
      <div style={{ display: "flex", color: "#9fe870", fontSize: 24 }}>4 Packed Ice → 4 Packed Ice Bricks · Java 26.4 + Bedrock 26.70</div>
    </div>,
    size,
  );
}
