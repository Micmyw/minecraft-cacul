import { ImageResponse } from "next/og";

export const alt = "Best Minecraft Pickaxe Enchantments — two builds and anvil order";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function PickaxeEnchantmentsImage() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "64px 76px", background: "#07131f", borderLeft: "18px solid #9fe870", color: "#f5f7ff", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", color: "#9fe870", fontSize: 25, letterSpacing: 3 }}><span>ANVILPILOT</span><span>PICKAXE BUILD GUIDE</span></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <span style={{ fontSize: 32, color: "#a5bfd1" }}>MINECRAFT</span>
        <span style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.04 }}>Best Pickaxe Enchantments</span>
        <span style={{ fontSize: 32, color: "#c7d7e2", marginTop: 16 }}>Fortune III or Silk Touch I · Four enchantments</span>
      </div>
      <div style={{ display: "flex", color: "#36d7d9", fontSize: 27 }}>Maximum levels · Fresh-book costs · Worked anvil order</div>
    </div>,
    size,
  );
}
