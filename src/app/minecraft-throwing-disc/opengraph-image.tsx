import { ImageResponse } from "next/og";
import { throwingDiscGuide } from "@/content/throwing-disc-guide";

export const alt = "Minecraft Throwing Disc — Announced Tiers and Unannounced Enchantments";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function ThrowingDiscGuideImage() {
  const { socialCard } = throwingDiscGuide;
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "66px 80px", background: "#07131f", borderLeft: "18px solid #36d7d9", color: "#f5f7ff", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", color: "#36d7d9", fontSize: 25, letterSpacing: 3 }}><span>ANVILPILOT</span><span>{socialCard.kicker}</span></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <span style={{ fontSize: 34, color: "#a5bfd1" }}>MINECRAFT</span>
        <span style={{ fontSize: 82, fontWeight: 700, lineHeight: 1.04 }}>{socialCard.title}</span>
        <span style={{ fontSize: 34, color: "#c7d7e2", marginTop: 16 }}>{socialCard.subtitle}</span>
      </div>
      <div style={{ display: "flex", color: "#9fe870", fontSize: 24 }}>{socialCard.status}</div>
    </div>,
    size,
  );
}
