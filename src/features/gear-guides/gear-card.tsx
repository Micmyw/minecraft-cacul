import { GearPixel } from "@/components/icons/gear-pixel";
import { siteConfig } from "@/lib/site-config";

const cards = {
  sword: ["Best sword", "enchantments", "Sharpness V or Smite V", "7 books  ·  49 levels"],
  boots: ["Best boots", "enchantments", "Depth Strider III  ·  66 levels", "Frost Walker II  ·  64 levels"],
  bow: ["Infinity", "vs Mending", "Infinity bow  ·  29 levels", "Mending bow  ·  26 levels"],
} as const;

export function GearCard({ item }: { item: keyof typeof cards }) {
  const [first, second, left, right] = cards[item];
  return (
    <div style={{
      display: "flex", flexDirection: "column", justifyContent: "space-between",
      width: "100%", height: "100%", padding: "56px 76px",
      backgroundImage: "linear-gradient(115deg, #141424, #30284a)", color: "#f5f4ff",
      borderTop: "12px solid #c5adff", fontFamily: "sans-serif",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", color: "#c5adff", fontSize: 26, letterSpacing: 3 }}>
        <span>ANVILPILOT</span><span>MINECRAFT JAVA {siteConfig.gameVersion}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 88, lineHeight: 1.06, fontWeight: 700, letterSpacing: -3 }}>
          <span>{first}</span><span>{second}</span>
          <span style={{ fontSize: 34, color: "#c6c5dd", marginTop: 24, letterSpacing: 0 }}>Fresh-book anvil order</span>
        </div>
        <GearPixel itemId={item} size={300} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 26, borderTop: "2px solid #534c6c", fontSize: 32 }}>
        <span style={{ color: "#7af1dc" }}>{left}</span><span style={{ color: "#c5adff" }}>{right}</span>
      </div>
    </div>
  );
}
