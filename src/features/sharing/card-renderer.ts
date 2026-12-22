import { drawGearPixel } from "@/components/icons/gear-pixel";
import { DEFAULT_GAME_VERSION } from "@/data/java/versions";
import type { CatalogSnapshot, PlanStateV1, SolveResult } from "@/domain/enchanting/types";
import { romanLevels } from "@/features/planner/planner-format";

export type CardResult = Extract<SolveResult, { status: "success" }>;

export function buildCardContent(
  state: PlanStateV1,
  result: CardResult,
  catalog: CatalogSnapshot,
  name: string,
) {
  const final = result.steps.at(-1)!.result;
  const item = catalog.items.find((entry) => entry.id === final.itemId);
  const itemName = item?.name ?? "Item";
  const version = state.gameVersion ?? DEFAULT_GAME_VERSION;
  const title = name.trim().replace(/\s+/gu, " ") || itemName;
  const custom = title !== itemName;
  // Inventory books can upgrade duplicates and discard unrelated enchantments.
  // Only the last anvil output describes the gear the player will end up with.
  const enchantments = final.enchantments.map(({ enchantmentId, level }) => {
    const definition = catalog.enchantments.find((entry) => entry.id === enchantmentId);
    const label = definition?.name ?? enchantmentId;
    return definition?.maxLevel === 1 ? label : `${label} ${romanLevels[level] ?? level}`;
  });
  const saved = result.levelsSaved && result.levelsSaved > 0 ? result.levelsSaved : 0;
  const levels = (count: number) => `${count} level${count === 1 ? "" : "s"}`;
  const text = [
    `${title}${custom ? ` (${itemName})` : ""} · Java ${version}`,
    enchantments.join(" · "),
    `${levels(result.totalLevels)} total · ${levels(result.highestStepCost)} at most per step`,
    ...(saved ? [`${levels(saved)} saved vs. sequential order`] : []),
    "Try my build on AnvilPilot",
  ].join("\n");
  return {
    title, version, itemId: item?.id ?? "anvil", itemName, custom, enchantments, text,
    total: result.totalLevels, peak: result.highestStepCost, steps: result.steps.length, saved,
  };
}

type Content = ReturnType<typeof buildCardContent>;
export const cardWidth = 1080;
export const cardHeight = (card: Content) => 498 + Math.ceil(card.enchantments.length / 2) * 66;

export function paintSky(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, 270);
  sky.addColorStop(0, "#1b1737");
  sky.addColorStop(1, "#524082");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, cardWidth, 270);
  const glow = ctx.createRadialGradient(885, 125, 20, 885, 125, 290);
  glow.addColorStop(0, "#af88ff");
  glow.addColorStop(0.5, "#8055d8a0");
  glow.addColorStop(1, "#754acd00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, cardWidth, 270);
  for (let i = 0; i < 58; i++) {
    ctx.fillStyle = i % 3 ? "#d3baff60" : "#fff8";
    ctx.fillRect((i * 347) % cardWidth, (i ** 2 * 123) % 231, 4, 4);
  }
  // Stepped ridges end flush with the enchantment list.
  for (const [color, heights] of [
    ["#332b59", [35, 28, 19, 19, 11, 17, 12, 15, 27, 35, 31, 42, 56, 48, 61, 46, 36, 58, 83, 94]],
    ["#171827", [13, 10, 5, 8, 4, 11, 10, 5, 12, 15, 18, 19, 27, 42, 27, 15, 22, 30, 48, 64]],
  ] as const) {
    ctx.fillStyle = color;
    heights.forEach((height, i) => ctx.fillRect(i * 54, 270 - height, 54, height));
  }
  for (const [x, y, size] of [[753, 60, 9], [980, 103, 6], [970, 202, 9], [805, 163, 5]]) {
    ctx.fillStyle = "#f7eeff";
    ctx.fillRect(x - size, y, size * 3, size);
    ctx.fillRect(x, y - size, size, size * 3);
  }
}

/** The preview itself is the export surface. No remote images or HTML rasterization. */
export function renderBuildCard(canvas: HTMLCanvasElement, card: Content) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const style = getComputedStyle(canvas);
  const block = style.getPropertyValue("--font-block") || "sans-serif";
  const body = style.getPropertyValue("--font-body") || "sans-serif";
  const text = (value: string, family: string, size: number, color: string, x: number, y: number, width: number) => {
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px ${family}`;
    const actual = ctx.measureText(value).width;
    if (actual > width) ctx.font = `700 ${Math.floor(size * width / actual)}px ${family}`;
    ctx.fillText(value, x, y, width);
  };

  ctx.fillStyle = "#171827";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  paintSky(ctx);
  drawGearPixel(ctx, "anvil", 58, 35, 46);
  text("AnvilPilot", block, 39, "#e3d2ff", 116, 72, 400);
  text(card.title, block, 78, "#ffffff", 56, 166, 675);
  const subtitle = card.custom ? `${card.itemName}  ·  Java ${card.version}` : `Java Edition ${card.version}`;
  text(subtitle, body, 37, "#dbd3fc", 60, 220, 620);
  drawGearPixel(ctx, card.itemId, 785, 37, 200);

  card.enchantments.forEach((name, index) => {
    const x = index % 2 ? 554 : 60;
    const y = 327 + Math.floor(index / 2) * 66;
    ctx.fillStyle = name.startsWith("Curse of") ? "#fc9da9" : "#c698ff";
    ctx.fillRect(x, y - 21, 22, 10);
    ctx.fillRect(x + 6, y - 27, 10, 22);
    text(name, body, 42, "#f0edff", x + 40, y, 427);
  });

  const top = canvas.height - 172;
  ctx.fillStyle = "#28263f";
  ctx.fillRect(0, top, cardWidth, 172);
  const metrics: [string, number, string][] = [
    ["Total levels", card.total, "#77ebc4"],
    ["Highest step", card.peak, "#f0ecff"],
    card.saved ? ["Levels saved", card.saved, "#77ebc4"] : ["Anvil steps", card.steps, "#f0ecff"],
  ];
  ctx.textAlign = "center";
  metrics.forEach(([label, value, color], i) => {
    const x = 180 + 360 * i;
    text(label, body, 36, "#d4cee9", x, top + 56, 331);
    text(String(value), block, 67, color, x, top + 136, 320);
    if (i > 0) {
      ctx.fillStyle = "#504967";
      ctx.fillRect(x - 180, top + 31, 2, 110);
    }
  });
  ctx.textAlign = "start";
}
