import { drawShareQr } from "./story-poster";
import { drawGearPixel } from "@/components/icons/gear-pixel";
import { DEFAULT_GAME_VERSION } from "@/data/java/versions";
import type { QuickPlanStateV1 } from "@/domain/enchanting/types";
import { formatEnchantmentLevel } from "@/domain/enchanting/combine";
import { paintSky } from "./card-renderer";

export function renderChallenge(canvas: HTMLCanvasElement, plan: QuickPlanStateV1, gear: string, total: number, perfect: boolean, url: string) {
  canvas.width = 1080;
  canvas.height = 1140;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const style = getComputedStyle(document.documentElement);
  const font = style.getPropertyValue("--font-block") || "sans-serif";
  const body = style.getPropertyValue("--font-body") || "sans-serif";
  function label(value: string, x: number, y: number, size: number, color: string, width = 960, family = font) {
    if (!ctx) return;
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px ${family}`;
    ctx.fillText(value, x, y, width);
  }
  ctx.fillStyle = "#171827";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  paintSky(ctx);
  drawGearPixel(ctx, "anvil", 58, 40, 42);
  label("AnvilPilot  /  CHALLENGE", 116, 74, 36, "#dbc8ff");
  label(gear, 56, 164, 76, "#ffffff", 675);
  label(`Java ${plan.gameVersion ?? DEFAULT_GAME_VERSION}  ·  ${plan.enchantments.length} fresh books`, 60, 219, 37, "#dbd3fc", 650, body);
  drawGearPixel(ctx, plan.targetItemId, 785, 37, 200);

  label(perfect ? "Can you match my score?" : "Can you beat my score?", 56, 345, 51, "#ffffff");
  label(total + (total === 1 ? " level" : " levels"), 53, 480, 128, "#7ff2c7");
  // Present the starting set in canonical order. Never print the solution on the card.
  const books = plan.enchantments.map(formatEnchantmentLevel).sort();
  books.forEach((name, i) => {
    const x = 58 + (i % 2) * 489;
    const y = 511 + Math.floor(i / 2) * 56 + (4 - Math.ceil(books.length / 2)) * 18;
    drawGearPixel(ctx, "book", x, y, 41);
    label(name, x + 53, y + 34, 38, "#e8ddff", 415, body);
  });

  ctx.fillStyle = "#2a2544";
  ctx.fillRect(0, 746, 1080, 394);
  label("Scan to play", 56, 871, 60, "#ffdb92", 557);
  label("Same books. Fewest levels wins.", 60, 939, 38, "#f5eeff", 565, body);
  label(new URL(url).host, 60, 1048, 34, "#ccb7ff", 560, body);
  if (!drawShareQr(ctx, url, 669, 766, 354)) throw new Error("Could not create a challenge code");
}
