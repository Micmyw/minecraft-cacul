import { ImageResponse } from "next/og";
import { throwingDiscGuide } from "@/content/throwing-disc-guide";

export const alt = "Minecraft Throwing Disc — Iron recipe, tiers and release window";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function ThrowingDiscGuideImage() {
  const { socialCard } = throwingDiscGuide;
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "66px 80px", background: "#171829", borderLeft: "18px solid #ffce83", color: "#f5f7ff", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", color: "#ffce83", fontSize: 25, letterSpacing: 3 }}><span>ANVILPILOT</span><span>{socialCard.kicker}</span></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <span style={{ fontSize: 34, color: "#a5bfd1" }}>MINECRAFT</span>
        <span style={{ fontSize: 82, fontWeight: 700, lineHeight: 1.04 }}>{socialCard.title}</span>
        <span style={{ fontSize: 34, color: "#c7d7e2", marginTop: 16 }}>{socialCard.subtitle}</span>
      </div>
      <div style={{ display: "flex", color: "#ffce83", fontSize: 24 }}>{socialCard.status}</div>
    </div>,
    size,
  );
}
