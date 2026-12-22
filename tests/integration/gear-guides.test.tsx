import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Sword, { metadata as swordMetadata } from "@/app/minecraft-sword-enchantments/page";
import Boots, { metadata as bootsMetadata } from "@/app/minecraft-boots-enchantments/page";
import Bow, { metadata as bowMetadata } from "@/app/minecraft-infinity-vs-mending/page";
import { solve } from "@/domain/enchanting/solver";
import { decodePlanState, planStateToSolveRequest } from "@/lib/share-state";
import { siteConfig } from "@/lib/site-config";
import { createCatalogSnapshot } from "@/workers/protocol";

afterEach(cleanup);

const guides = [
  { page: Sword, metadata: swordMetadata, source: "sword_enchantments", preset: "maxed_sword", shot: "sword-challenge" },
  { page: Boots, metadata: bootsMetadata, source: "boots_enchantments", preset: "survival_boots", shot: "boots-result" },
  { page: Bow, metadata: bowMetadata, source: "infinity_vs_mending", preset: "infinity_bow", shot: "bow-inventory" },
];

function destination(name: RegExp) {
  return new URL(screen.getByRole("link", { name }).getAttribute("href")!, siteConfig.url);
}

async function verifyOrder(total: number, peak: number, choice: string, preset: string | null, count: number) {
  const url = destination(/^Edit .* build$/);
  expect(url.searchParams.get("preset_id")).toBe(preset);
  const decoded = decodePlanState(url.hash.slice(6), createCatalogSnapshot());
  if (!decoded.ok || decoded.state.plannerMode !== "quick") throw new Error("Invalid guide link");
  expect(decoded.state.gameVersion).toBe(siteConfig.gameVersion);
  const books = decoded.state.enchantments;
  expect(books).toHaveLength(count);
  expect(books.map(({ enchantmentId }) => enchantmentId)).toContain(choice);
  const result = await solve(planStateToSolveRequest(decoded.state));
  expect(result).toMatchObject({ status: "success", quality: "exact-optimal", totalLevels: total, highestStepCost: peak });
  if (result.status !== "success") return;
  expect(screen.getByText(`${total} levels total`)).toBeVisible();
  const list = screen.getByRole("list", { name: /anvil checklist/i });
  const steps = within(list).getAllByRole("checkbox");
  expect(steps).toHaveLength(count);
  result.steps.forEach((step, i) => {
    expect(steps[i]).toHaveAccessibleName(new RegExp(`Step ${i + 1}.*Left slot.*Right slot.* ${step.levelCost} levels`));
  });
}

describe.each(guides)("$source", ({ page, metadata, source, preset, shot }) => {
  it("publishes indexable article metadata and internal calculator, inventory and challenge links", async () => {
    const path = `/minecraft-${source.replaceAll("_", "-")}`;
    expect(metadata).toMatchObject({
      alternates: { canonical: path },
      robots: { index: true, follow: true },
      openGraph: { type: "article", url: path, images: [{ url: `${path}/opengraph-image` }] },
    });
    const { container } = render(await page());
    expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
    const graph = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!)["@graph"];
    expect(graph[0].mainEntityOfPage).toBe(siteConfig.url + path);
    expect(graph[1].itemListElement.at(-1).item).toBe(siteConfig.url + path);
    expect(container.querySelector("figure img")).toHaveAttribute("src", `/images/guides/${shot}.png`);
    expect(container.querySelector(`a[href="/minecraft-anvil-challenge#${preset}"]`)).toBeTruthy();
    for (const anchor of container.querySelectorAll("a")) {
      const url = new URL(anchor.getAttribute("href")!, siteConfig.url);
      expect(url.origin).toBe(siteConfig.url);
    }
    expect(destination(/^Edit .* build$/).searchParams.get("guide_source")).toBe(source);
    const inventory = destination(/Use my own inventory/);
    expect(inventory.hash).toBe("#inventory");
    expect(inventory.searchParams.get("guide_source")).toBe(source);
    expect(inventory.searchParams.has("preset_id")).toBe(false);
  });
});

it("switches damage type, removes Knockback and keeps separate progress for each sword", async () => {
  render(await Sword());
  await verifyOrder(49, 14, "sharpness", "maxed_sword", 7);
  expect(screen.getByRole("table")).toHaveTextContent("+12.5");
  fireEvent.click(screen.getByRole("checkbox", { name: /Step 1.*Fresh sword.*Looting III/ }));
  expect(screen.getByRole("status")).toHaveTextContent("1 of 7 done · 43 levels left");
  fireEvent.click(screen.getByRole("button", { name: /Smite V/ }));
  await verifyOrder(49, 14, "smite", null, 7);
  expect(screen.getByRole("status")).toHaveTextContent("0 of 7 done");
  fireEvent.click(screen.getByRole("checkbox", { name: /Include Knockback/ }));
  await verifyOrder(44, 11, "smite", null, 6);
  fireEvent.click(screen.getByRole("button", { name: /Sharpness V/ }));
  await verifyOrder(44, 11, "sharpness", null, 6);
  fireEvent.click(screen.getByRole("checkbox", { name: /Include Knockback/ }));
  expect(screen.getByRole("checkbox", { name: /Step 1/ })).toBeChecked();
});

it("solves both boot movement choices with and without Thorns and supports a full checklist reset", async () => {
  render(await Boots());
  await verifyOrder(66, 16, "depth_strider", "survival_boots", 7);
  fireEvent.click(screen.getByRole("checkbox", { name: /Include Thorns/ }));
  await verifyOrder(49, 12, "depth_strider", null, 6);
  fireEvent.click(screen.getByRole("button", { name: /Frost Walker II/ }));
  await verifyOrder(47, 12, "frost_walker", null, 6);
  fireEvent.click(screen.getByRole("checkbox", { name: /Include Thorns/ }));
  await verifyOrder(64, 16, "frost_walker", null, 7);
  for (const step of screen.getAllByRole("checkbox", { name: /^Step/ })) fireEvent.click(step);
  expect(screen.getByRole("status")).toHaveTextContent("Build complete");
  fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
  expect(screen.getByRole("status")).toHaveTextContent("0 of 7 done · 64 levels left");
});

it("charges special arrows for both bows and includes one normal arrow only for normal shots", async () => {
  render(await Bow());
  await verifyOrder(29, 10, "infinity", "infinity_bow", 5);
  fireEvent.click(screen.getByRole("button", { name: /Mending/ }));
  await verifyOrder(26, 9, "mending", "mending_bow", 5);
  expect(screen.getByText("17 arrows")).toBeVisible();
  expect(screen.getByText("144 arrows")).toBeVisible();
  const normal = screen.getByLabelText("Normal shots");
  const special = screen.getByLabelText("Tipped or spectral");
  fireEvent.change(normal, { target: { value: "0" } });
  expect(screen.getAllByText("16 arrows")).toHaveLength(2);
  fireEvent.change(special, { target: { value: "0" } });
  expect(screen.getAllByText("0 arrows")).toHaveLength(2);
  fireEvent.change(normal, { target: { value: "64" } });
  expect(screen.getByText("1 arrow")).toBeVisible();
  expect(screen.getByText("64 arrows")).toBeVisible();
  for (const value of ["", "-1", "0.5", "4097"]) {
    fireEvent.change(special, { target: { value } });
    expect(screen.getByText(/Use whole numbers/)).toBeVisible();
  }
});
