// Start a production build locally, then run this file. Rebuild after adding new assets.
import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const output = resolve("public/images/guides");
const sizes = {};
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
async function capture(page, name, selector) {
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(0, 0);
  const target = page.locator(selector);
  await target.scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const png = await target.screenshot({ animations: "disabled", path: resolve(output, name + ".png") });
  sizes[name] = [png.readUInt32BE(16), png.readUInt32BE(20)];
  console.log(name, sizes[name], Math.round(png.length / 1024) + "KB");
}

async function visit(route, width = 1260) {
  const page = await browser.newPage({ viewport: { width, height: 1650 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(6500);
  await page.goto("http://127.0.0.1:3000" + route, { waitUntil: "networkidle" });
  return page;
}
function button(page, name) { return page.getByRole("button", { name, exact: true }); }
try {
  for (const [name, route, selector, width] of [
    ["ice", "packed-ice-bricks", '[data-guide-tool="ice-materials"]', 820],
    ["disc", "throwing-disc", '[data-guide-tool="disc-recipe"]', 820],
    ["anvil-budget", "prior-work-penalty", '[data-capture="anvil-budget"]', 960],
    ["anvil-limit", "anvil-too-expensive", '[data-capture="anvil-limit"]', 960],
    ["pickaxe", "pickaxe-enchantments", "#anvil-order", 960],
    ["trident", "enchantments", "#enchantment-finder", 1090],
    ["table-odds", "enchanting-table-calculator", "#table-odds", 1250],
  ]) {
    const p = await visit("/minecraft-" + route, width);
    if (name === "ice") await button(p, "Calculate 81 bricks").click();
    if (name === "pickaxe") {
      await p.locator(selector).getByRole("checkbox").first().press("Space");
    }
    if (name === "trident") {
      await p.locator('button[data-gear="trident"]').click();
      await p.locator("#riptide button").first().click();
    }
    await capture(p, name, selector);
    if (name === "table-odds") {
      await p.getByLabel("What you got").selectOption({ label: "Fortune III" });
      await p.getByLabel("Add a book").selectOption("mending");
      await capture(p, "table-roll", "#anvil-handoff");
    }
    await p.close();
  }
  for (const [name, item, spell, level] of [
    ["inventory", "pickaxe", "Efficiency", "4"], ["bow-inventory", "bow", "Power", "4"],
  ]) {
    const p = await visit("/#inventory");
    await p.locator("#inventory-target").selectOption(item);
    await p.locator("#target-prior-work").fill("2");
    const target = p.locator(".target-card");
    await target.getByLabel("Add enchantment").fill(spell);
    await target.getByRole("option", {name: new RegExp("^" + spell + " +Max level:")}).click();
    await target.locator(".selected-enchantments select").selectOption(level);
    await p.keyboard.press("Tab");
    await capture(p, name, ".target-card");
    await p.close();
  }
  for (const [name, label] of [
    ["fortune-result", "Fortune Pickaxe"], ["silk-result", "Silk Touch Pickaxe"], ["boots-result", "Survival Boots"],
  ]) {
    const p = await visit(name === "silk-result" ? "/minecraft-pickaxe-enchantments" : "/");
    if (name === "silk-result") await p.getByRole("link", { name: "Load " + label }).first().click();
    else await button(p, label).click();
    await button(p, "Calculate Anvil Order").click();
    await p.locator(".result-metrics").waitFor();
    await capture(p, name, ".result-summary");
    await p.close();
  }
  const arena = await visit("/minecraft-anvil-challenge");
  const play = arena.locator("[data-challenge]");
  await button(play, "Fortune III").click();
  await capture(arena, "challenge", "[data-challenge]");
  for (const name of ["Fortune III", "Efficiency V", "Unbreaking III", "Mending I"]) {
    if (name !== "Fortune III") await button(play, name).click();
    await button(play, /^Merge ·/).click();
  }
  await button(play, "Copy challenge").waitFor();
  await capture(arena, "relay", "[data-challenge]");
  await button(arena, /Maxed Sword/).click();
  await button(play, "Looting III").click();
  await capture(arena, "sword-challenge", "[data-challenge]");
  await writeFile("src/components/guide-sizes.json", JSON.stringify(sizes, null, 2) + "\n");
} finally {
  await browser.close();
}
