import { ImageResponse } from "next/og";

export const alt = "Silk Touch vs Fortune — Minecraft pickaxe comparison";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function SilkTouchVsFortuneImage() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "64px 76px", background: "#07131f", borderLeft: "18px solid #36d7d9", color: "#f5f7ff", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", color: "#36d7d9", fontSize: 25, letterSpacing: 3 }}><span>ANVILPILOT</span><span>MINING FIELD GUIDE</span></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <span style={{ fontSize: 32, color: "#a5bfd1" }}>MINECRAFT</span>
        <span style={{ fontSize: 74, fontWeight: 700, lineHeight: 1.05 }}>Silk Touch vs Fortune</span>
        <span style={{ fontSize: 33, color: "#c7d7e2", marginTop: 16 }}>Keep the block. Or collect its resources.</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 27 }}><span style={{ color: "#36d7d9" }}>SILK TOUCH I · Blocks &amp; ice</span><span style={{ color: "#9fe870" }}>FORTUNE III · Resource drops</span></div>
    </div>,
    size,
  );
}
