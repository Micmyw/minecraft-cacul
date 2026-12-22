import { OreSample } from "./ore-sample";

export function MiningCard({ guide }: { guide: "builds" | "drops" }) {
  const builds = guide === "builds";
  const accent = builds ? "#c5adff" : "#7af1dc";
  return (
    <div style={{
      display: "flex", flexDirection: "column", justifyContent: "space-between",
      width: "100%", height: "100%", padding: "56px 76px",
      backgroundImage: "linear-gradient(115deg, #141424, #30284a)", color: "#f5f4ff",
      borderTop: `12px solid ${accent}`, fontFamily: "sans-serif",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", color: accent, fontSize: 26, letterSpacing: 3 }}>
        <span>ANVILPILOT</span><span>MINECRAFT JAVA</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 88, lineHeight: 1.05, fontWeight: 700, letterSpacing: -3 }}>
          <span>{builds ? "Best Pickaxe" : "Silk Touch"}</span>
          <span>{builds ? "Enchantments" : "vs Fortune"}</span>
          <span style={{ fontSize: 34, color: "#c6c5dd", marginTop: 24, letterSpacing: 0 }}>
            {builds ? "Four steps with fresh books" : "Compare drops from 20 blocks"}
          </span>
        </div>
        <OreSample color={accent} size={326} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 26, borderTop: "2px solid #534c6c", fontSize: 32 }}>
        <span style={{ color: "#7af1dc" }}>{builds ? "Fortune III · 23 levels" : "Fortune III · 1–4 diamonds"}</span>
        <span style={{ color: "#c5adff" }}>{builds ? "Silk Touch I · 21 levels" : "Silk Touch I · 1 diamond ore"}</span>
      </div>
    </div>
  );
}
