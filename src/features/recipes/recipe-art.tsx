import type { IceProduct } from "@/content/packed-ice-guide";
import styles from "./recipes.module.css";

type Piece = IceProduct | "ice" | "regular" | "ingot" | "disc" | "diamond" | "netherite" | "template" | "alloy";

// Original isometric inventory symbols. The facets share a one-in-two slope
// so a half-height slab, a stair tread and the wall post read at small sizes.
function IceShape({ piece }: { piece: IceProduct | "ice" | "regular" }) {
  if (piece === "regular") {
    return <>
      <path fill="#aadcff" d="M2 8 16 1 30 8 16 15Z" />
      <path fill="#5393dd" d="M2 8 16 15V31L2 24Z" />
      <path fill="#3a5fa6" d="M16 15 30 8V24L16 31Z" />
      <path fill="#ccf6ff" d="M3 15 7 11 10 13 3 20ZM20 16 27 12 18 24V20Z" />
      <path fill="none" stroke="#e1faff" d="M2 8 16 15 30 8M16 15V30M12 4 5 8M7 24 13 17" />
    </>;
  }
  if (piece === "walls") {
    return <>
      <path fill="#b5f6ff" d="M1 10 11 5 19 9 9 14Z M13 16 23 11 31 15 21 20Z" />
      <path fill="#65c5ff" d="M1 10 9 14V24L1 20Z M13 16 21 20V30L13 26Z" />
      <path fill="#366ac9" d="M21 20 31 15V25L21 30Z" />
      <path fill="#c5fcff" d="M6 6 16 1 26 6 16 11Z" />
      <path fill="#77d5fe" d="M6 6 16 11V30L6 25Z" />
      <path fill="#428be8" d="M16 11 26 6V17L21 20V28L16 30Z" />
      <path fill="none" stroke="#2e5cb8" d="M1 15 16 22 21 25 31 20M6 12 16 17 26 12M11 15V20M22 9V14" />
    </>;
  }
  if (piece === "stairs") {
    return <>
      <path fill="#bffeff" d="M2 8 16 1 23 4.5 9 11.5Z M9 19 23 12 30 15.5 16 22.5Z" />
      <path fill="#83dfff" d="M2 8 9 11.5V19L16 22.5V31L2 24Z" />
      <path fill="#438dce" d="M9 11.5 23 4.5V12L9 19Z" />
      <path fill="#316ac5" d="M16 22.5 30 15.5V24L16 31Z" />
      <path fill="none" stroke="#488dd2" d="M2 16 9 19M6 10V18M9 20V28M8 5 16 9M16 16 23 19" />
      <path stroke="#f0ffff" d="M2 8 9 11.5 23 4.5M9 19 16 22.5 30 15.5" fill="none" />
      <path stroke="#254f99" d="M16 8V15M24 19V27" />
    </>;
  }
  const slab = piece === "slabs";
  return <g transform={slab ? "translate(0 5)" : undefined}>
    <path fill="#c7faff" d="M2 8 16 1 30 8 16 15Z" />
    <path fill="#73d0ff" d={slab ? "M2 8 16 15V23L2 16Z" : "M2 8 16 15V31L2 24Z"} />
    <path fill="#4082de" d={slab ? "M16 15 30 8V16L16 23Z" : "M16 15 30 8V24L16 31Z"} />
    {piece === "ice" ? <>
      <path fill="#eaffff" d="M2 8 10 7 14 3 18 3 9 10Z M5 11 7 12 3 18V15Z M13 15 15 16 9 24 6 23Z" />
      <path fill="#6bafff" d="M25 14 28 12V16L19 26V22Z M3 21 11 25 15 22V29L3 23Z" />
      <path stroke="#d3fbff" d="M25 8 20 10M19 18V20M4 11V13" />
    </> : piece === "chiseled" ? <>
      <path fill="none" stroke="#469ade" strokeWidth="2" d="M8 8 16 4 24 8 16 12ZM5 14 9 16V20L13 22V26L9 24V20L5 18Z" />
      <path fill="#a7eaff" d="M19 17 22 15V18L26 16V13L28 12V22L26 23V20L22 22V25L19 26Z" />
      <path fill="#fff" d="M7 19 9 17 12 22 9 23Z" />
    </> : <>
      <path stroke="#6ac1ed" fill="none" d="M9 5 23 12 M9 12 16 8 M16 8 23 5" />
      <path stroke="#326fbd" fill="none" d="M2 12 16 19M9 12V16M5 14V18M13 18V22" />
      <path stroke="#2859a8" fill="none" d="M16 19 30 12M23 12V16M19 18V22M27 14V18" />
      {!slab && <path stroke="#2d64b5" fill="none" d="M2 16 16 23 30 16 M2 20 16 27 30 20 M9 20V24 M23 20V24 M5 22V26M13 26V30M19 26V30M27 22V26" />}
    </>}
    <path fill="none" stroke="#efffff" d="M2 8 16 15 30 8 M16 15V18" />
  </g>;
}

function MetalShape({ piece }: { piece: "ingot" | "alloy" | "template" | "disc" | "diamond" | "netherite" }) {
  if (piece === "template") return <>
    <path fill="#793958" d="M4 9 17 2 28 7V23L16 30 4 25Z" />
    <path fill="#c36367" d="M4 9 17 2 27 7V20L15 27 4 22Z" />
    <path fill="#552557" d="M8 11 17 6 23 9V18L15 23 8 20Z" />
    <path fill="#a3ffef" d="M16 8 22 15H18V19L14 21V15H10Z" />
  </>;
  const [light, mid, shade] = piece === "diamond" ? ["#a9ffed", "#21ccda", "#007394"] :
    piece === "netherite" || piece === "alloy" ? ["#e1c4df", "#9e83a6", "#473350"] :
      ["#faffff", "#b7c9ec", "#6380b3"];
  if (piece === "ingot" || piece === "alloy") return <>
    <path fill={shade} d="M2 15 19 6 28 10 31 17 13 27 1 21Z" />
    <path fill={mid} d="M5 14 13 18V25L2 20Z M13 18 28 10 29 15 13 23Z" />
    <path fill={light} d="M4 14 20 6 28 10 12 18Z" />
    <path stroke={shade} fill="none" d="M11 11 19 15M16 9 24 13" />
  </>;
  return <>
    <path fill={shade} d="M1 15 4 11 11 8 23 8 29 11 31 15V19L27 23 19 26H11L4 23 1 20Z" />
    <path fill={mid} d="M1 14 5 10 13 7H23L29 10 31 14 28 18 20 21H10L4 19Z" />
    <path fill={light} d="M2 13 5 10 13 7H23L29 10 30 13 25 11 18 9 10 12 6 16 3 16Z M12 20 22 17 27 15 26 18 19 21H12Z" />
    <path fill={shade} d="M8 15 15 11H22L25 13 18 17H11Z" />
    <path fill="#202039" d="M11 15 17 12H22L17 15Z" />
    <path fill="#ffcf72" d="M5 18H9V21H5Z M24 9H27V12H24Z" />
  </>;
}

export function RecipeArt({ piece }: { piece: Piece }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" width="36" height="36" className={styles.piece} shapeRendering="crispEdges">
      {piece === "ice" || piece === "regular" || piece === "bricks" || piece === "stairs" || piece === "slabs" || piece === "walls" || piece === "chiseled"
        ? <IceShape piece={piece} /> : <MetalShape piece={piece} />}
    </svg>
  );
}

export function CraftingGrid({ slots, input, output, count }: {
  slots: readonly number[]; input: Piece; output: Piece; count: number;
}) {
  return (
    <div className={styles.craft} aria-hidden="true">
      <div className={styles.grid}>{Array.from({ length: 9 }, (_, i) => (
        <span key={i}>{slots.includes(i) && <RecipeArt piece={input} />}</span>
      ))}</div>
      <svg width="30" height="22" viewBox="0 0 30 22" fill="currentColor" aria-hidden="true">
        <path d="M0 8H16V1H20V5H24V9H29V13H24V17H20V21H16V14H0Z" />
      </svg>
      <span className={styles.output}><RecipeArt piece={output} /><b>{count}</b></span>
    </div>
  );
}
