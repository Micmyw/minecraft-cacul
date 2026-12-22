import qrcode from "qrcode-generator";
import { drawGearPixel } from "@/components/icons/gear-pixel";
import { siteConfig } from "@/lib/site-config";

type AnvilStory = {
  kind: "build" | "challenge";
  title: string;
  enchantments: string[];
  levels: number;
  peak?: number;
};

type TableStory = {
  kind: "table";
  shelves: number;
  slot: string;
  level: string;
  odds: { name: string; percent: string }[];
};

export type StoryContent = (AnvilStory | TableStory) & {
  itemId: string;
  gear: string;
  version: string;
  url: string;
};

type Context = CanvasRenderingContext2D;
const width = 1080;
const height = 1920;
const ink = "#10101c";
const violet = "#c5a6ff";
const mint = "#78e6bd";
const gold = "#ffd77f";
const white = "#faf7ff";

function shareUrl(value: string) {
  try {
    const link = new URL(value);
    const local = typeof window !== "undefined" && link.origin === window.location.origin;
    if (!local && link.origin !== siteConfig.url) return;
    if (!/^https?:$/.test(link.protocol) || link.username || link.password) return;
    return link;
  } catch {
    return;
  }
}

/** Keep four white modules on every edge. Leave the canvas untouched if a
 * full-size module would be too small to survive typical story downscaling. */
export function drawShareQr(ctx: Context, url: string, x: number, y: number, size: number): boolean {
  const link = shareUrl(url);
  if (!link || link.href.length > 512) return false;
  const code = qrcode(0, "M");
  code.addData(link.href);
  code.make();
  const count = code.getModuleCount();
  const cell = Math.floor(size / (count + 8));
  if (cell < 5) return false;

  const quiet = Math.floor((size - count * cell) / 2);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#0b0912";
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (code.isDark(row, col)) ctx.fillRect(quiet + col * cell, quiet + row * cell, cell, cell);
    }
  }
  ctx.restore();
  return true;
}

function spark(ctx: Context, x: number, y: number, unit: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x - unit * 2, y, unit * 5, unit);
  ctx.fillRect(x, y - unit * 2, unit, unit * 5);
  ctx.fillRect(x - unit, y - unit, 3 * unit, 3 * unit);
}

function pine(ctx: Context, x: number, base: number, unit: number) {
  ctx.fillRect(x, base - 14 * unit, unit, 14 * unit);
  for (let tier = 0; tier < 3; tier++) {
    for (let row = 0; row < 4; row++) {
      const reach = (tier + row) * unit;
      ctx.fillRect(x - reach, base - (14 - tier * 3 - row) * unit, reach * 2 + unit, unit);
    }
  }
}

/** A stepped moon, mountain ridges and pines. The same inputs always paint
 * the same sky, including when a late font load triggers a second render. */
function landscape(ctx: Context) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, ink);
  sky.addColorStop(.15, "#30255c");
  sky.addColorStop(.25, "#7550a5");
  sky.addColorStop(.34, "#1c1931");
  sky.addColorStop(.57, ink);
  sky.addColorStop(.79, "#24203e");
  sky.addColorStop(1, "#554582");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(518, 416, 75, 518, 416, 390);
  glow.addColorStop(0, "#a88afa");
  glow.addColorStop(1, "#795bdd00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, 640);
  for (let i = 0; i < 180; i++) {
    const side = 2 + (i % 4);
    ctx.fillStyle = i % 3 ? "#d8dfff69" : "#fff2bfad";
    ctx.fillRect((i * 293) % width, (i * i * 53 + 29 * i) % 550, side, side);
  }
  for (let i = -15; i <= 15; i++) {
    const radius = Math.round(Math.sqrt(15.5 ** 2 - i ** 2)) * 10;
    ctx.fillStyle = i < -6 ? "#fff2ca" : i < 3 ? "#ffdfab" : "#f6afad";
    ctx.fillRect(518 - radius, 414 + 10 * i, 2 * radius, 10);
  }
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ["#604687", "#3b3162", "#1c1931"][layer];
    for (let x = 0; x < width; x += 20) {
      const ridge = Math.sin(x / 67 + layer * 2.4) * 32 + Math.cos(x / 25) * 11;
      const top = Math.round((510 + layer * 42 + ridge - Math.abs(x - 520) * .24) / 12) * 12;
      ctx.fillRect(x, top, 20, 669 - top);
      if (layer > 0 && x % 80 === 0 && Math.abs(x - 520) > 235) pine(ctx, x, top + 32, 5 + x % 7);
    }
  }
  const shade = ctx.createLinearGradient(0, 488, 0, 736);
  shade.addColorStop(0, "#1c193100");
  shade.addColorStop(.62, "#1c1931");
  shade.addColorStop(1, "#1a172e");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 488, width, 248);

  for (const [x, y, s] of [[113, 96, 5], [315, 352, 8], [747, 302, 5], [716, 452, 9], [911, 139, 6]]) {
    spark(ctx, x, y, s, white);
  }
  for (let i = 0; i < 44; i++) {
    const x = i * 26;
    const y = 1780 - Math.round(Math.cos(i * .31) * 4) * 12;
    ctx.fillStyle = "#2c254c";
    ctx.fillRect(x, y, 26, height - y);
    if (i % 3 === 0) pine(ctx, x, y + 24, 6 + i % 5);
    ctx.fillStyle = ink;
    ctx.fillRect(x, y + 80, 26, height - y - 80);
    if (i % 5 === 1) pine(ctx, x, y + 110, 10 + i % 6);
    if (i % 2) spark(ctx, x, 1656 + (i * 87) % 160, 2 + i % 3, "#f9d682b0");
  }
}

function makeLabel(ctx: Context, block: string) {
  return (value: string, x: number, y: number, size: number, color: string,
    limit: number, family = block, align: CanvasTextAlign = "center", weight = 700) => {
    ctx.font = `${weight} ${size}px ${family}`;
    const fit = Math.min(1, limit / Math.max(1, ctx.measureText(value).width));
    if (fit < 1) ctx.font = `${weight} ${Math.floor(size * fit)}px ${family}`;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, limit);
  };
}

type Label = ReturnType<typeof makeLabel>;

function drawTable(ctx: Context, label: Label, body: string, table: TableStory) {
  const metrics = [
    [String(table.shelves), table.shelves === 1 ? "Bookshelf" : "Bookshelves", mint],
    [table.slot, "Slot", violet],
    [table.level, "Offer level", gold],
  ];
  metrics.forEach(([value, name, color], i) => {
    const x = 228 + 290 * i;
    label(value, x, 791, 70, color, 248);
    label(name, x, 838, 32, "#e6e2f6", 248, body, "center", 600);
    ctx.fillStyle = "#595076";
    if (i) ctx.fillRect(x - 147, 738, 4, 97);
  });
  label("Chance to receive", 518, 900, 32, violet, 342, body);
  if (!table.odds.length) {
    drawGearPixel(ctx, "book", 478, 942, 80);
    label("No eligible enchantments", 518, 1074, 47, white, 844);
    label("Try another slot or shelf count.", 518, 1129, 34, "#e6e2f6", 844, body, "center", 600);
    return;
  }
  // Multiple enchantments can appear together. Keep the given percentages
  // instead of normalizing them to a total of 100%.
  const odds = table.odds.slice(0, 3);
  const start = 1052 - (odds.length - 1) * 38;
  odds.forEach(({ name, percent }, i) => {
    const y = start + i * 76;
    drawGearPixel(ctx, "book", 110, y - 40, 50);
    label(name, 178, y, 41, white, 520, body, "left", 600);
    label(percent, 925, y, 48, mint, 205, undefined, "right");
  });
}

function drawAnvil(ctx: Context, label: Label, body: string, content: AnvilStory) {
  const challenge = content.kind === "challenge";
  const words = challenge ? [...content.enchantments].sort() : content.enchantments;
  if (challenge || content.peak === undefined) {
    label(`${content.levels} ${content.levels === 1 ? "level" : "levels"}`, 518, 815, 115, mint, 852);
  } else {
    for (const [index, value] of [content.levels, content.peak].entries()) {
      const cx = index ? 727 : 308;
      label(String(value), cx, 795, 92, index ? violet : mint, 360);
      label(index ? "Highest step" : "Total levels", cx, 838, 32, "#e6e2f6", 360, body, "center", 600);
    }
    ctx.fillStyle = "#595076";
    ctx.fillRect(516, 738, 4, 97);
  }

  const category = challenge ? "fresh books" : words.length === 1 ? "enchantment" : "enchantments";
  label(`${words.length} ${category}`, 518, 900, 32, violet, 342, body);
  const columns = words.length > 3 ? 2 : 1;
  const rows = Math.ceil(words.length / columns);
  const gap = Math.min(72, 235 / Math.max(1, rows));
  const start = 1052 - ((rows - 1) * gap) / 2;
  // Center each list as a group while keeping the book icons aligned.
  ctx.font = `600 35px ${body}`;
  const textWidth = columns === 1 ? 533 : 372;
  const widths = [0, 0];
  words.forEach((name, i) => {
    const w = 55 + Math.min(textWidth, ctx.measureText(name).width);
    widths[i % columns] = Math.max(widths[i % columns], w);
  });
  const gutter = columns === 1 ? 0 : Math.min(100, 880 - widths[0] - widths[1]);
  const left = 518 - (widths[0] + gutter + widths[1]) / 2;
  words.forEach((name, i) => {
    const x = Math.round(left + i % columns * (widths[0] + gutter));
    const y = Math.round(start + Math.floor(i / columns) * gap);
    drawGearPixel(ctx, "book", x, y - 34, 43);
    label(name, x + 55, y, 35, name.startsWith("Curse of") ? "#ffaab9" : white, textWidth, body, "left", 600);
  });
}

const invitations = {
  build: ["Try this", "build", "Scan to open", "Build it on AnvilPilot"],
  // Use the same invitation at every score without hinting at the minimum.
  challenge: ["Your", "turn!", "Scan to play", "Can you match my score?"],
  table: ["Try this", "setup", "Scan to check odds", "Check odds on AnvilPilot"],
};

/** The image is usable even when a long link would make the QR unreadable.
 * Return whether the caller can invite the reader to scan this image. */
export function renderStory(canvas: HTMLCanvasElement, content: StoryContent): boolean {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const style = getComputedStyle(document.documentElement);
  const block = style.getPropertyValue("--font-block").trim() || "Tektur, sans-serif";
  const body = style.getPropertyValue("--font-display").trim() || "Sora, sans-serif";
  const label = makeLabel(ctx, block);
  ctx.imageSmoothingEnabled = false;
  landscape(ctx);

  // Keep the artwork full bleed and the information clear of story controls.
  drawGearPixel(ctx, "anvil", 79, 182, 60);
  label("AnvilPilot", 151, 229, 48, white, 340, block, "left");
  label(`Java ${content.version}`, 939, 225, 32, "#e7dcff", 348, body, "right", 600);
  drawGearPixel(ctx, content.itemId, 378, 274, 280);

  const title = content.kind === "build" ? content.title.trim() || content.gear : content.gear;
  const tag = content.kind === "table" ? "ENCHANTING TABLE" : content.kind === "challenge"
    ? "ANVIL CHALLENGE" : title === content.gear ? "MY BUILD" : content.gear.toUpperCase() + " BUILD";
  label(tag, 518, 598, 31, gold, 800, body);
  label(title, 518, 694, 89, white, 860);
  ctx.fillStyle = "#5d507d";
  ctx.fillRect(81, 888, 238, 3);
  ctx.fillRect(717, 888, 238, 3);
  spark(ctx, 322, 886, 5, violet);
  spark(ctx, 710, 886, 5, violet);
  if (content.kind === "table") drawTable(ctx, label, body, content);
  else drawAnvil(ctx, label, body, content);

  const host = shareUrl(content.url)?.host ?? new URL(siteConfig.url).host;
  const hasQr = drawShareQr(ctx, content.url, 86, 1200, 388);
  const [first, second, scan, fallback] = invitations[content.kind];
  if (hasQr) {
    label(first, 526, 1292, 69, white, 406, block, "left");
    label(second, 526, 1370, 85, gold, 406, block, "left");
    if (content.kind === "challenge") label("Lowest cost wins.", 526, 1422, 32, white, 406, body, "left", 600);
    label(scan, 526, 1487, 39, mint, 404, body, "left");
    label(host, 526, 1549, 29, "#dfd8ff", 410, body, "left", 500);
  } else {
    drawGearPixel(ctx, "anvil", 454, 1204, 128);
    label(fallback, 518, 1420, 61, gold, 860);
    label(host, 518, 1506, 43, white, 860, body, "center", 600);
  }
  return hasQr;
}
