import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PickaxeEnchantmentsPage, { metadata as pickaxeMetadata } from "@/app/minecraft-pickaxe-enchantments/page";
import SilkTouchVsFortunePage, { metadata as silkTouchMetadata } from "@/app/minecraft-silk-touch-vs-fortune/page";
import { freshPickaxeExamples, miningGuidePresets, miningGuideReviewedAt, pickaxeGuide, silkTouchGuide } from "@/content/mining-guides";
import { DEFAULT_GAME_VERSION } from "@/data/java/catalog";
import { solve } from "@/domain/enchanting/solver";
import { decodePlanState, planStateToSolveRequest } from "@/lib/share-state";
import { siteConfig } from "@/lib/site-config";
import { createCatalogSnapshot } from "@/workers/protocol";

afterEach(cleanup);

const pages = [
  { guide: silkTouchGuide, Page: SilkTouchVsFortunePage, metadata: silkTouchMetadata },
  { guide: pickaxeGuide, Page: PickaxeEnchantmentsPage, metadata: pickaxeMetadata },
];

describe.each(pages)("$guide.navLabel guide integration", ({ guide, Page, metadata }) => {
  it("has its own canonical, social metadata, Article, and matching breadcrumbs", () => {
    expect(metadata).toMatchObject({
      title: { absolute: guide.title },
      description: guide.description,
      alternates: { canonical: guide.pathname },
      robots: { index: true, follow: true },
      openGraph: {
        type: "article", title: guide.title, description: guide.description,
        url: guide.pathname, modifiedTime: miningGuideReviewedAt,
        images: [{ url: `${guide.pathname}/opengraph-image`, width: 1200, height: 630 }],
      },
      twitter: { card: "summary_large_image", title: guide.title, description: guide.description, images: [{ url: `${guide.pathname}/opengraph-image` }] },
    });
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const schema = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!);
    const article = schema["@graph"].find((node: { "@type": string }) => node["@type"] === "Article");
    const breadcrumbs = schema["@graph"].find((node: { "@type": string }) => node["@type"] === "BreadcrumbList");
    expect(article.mainEntityOfPage).toBe(`${siteConfig.url}${guide.pathname}`);
    expect(article.headline).toBe(guide.title);
    expect(article.image).toBe(`${siteConfig.url}${guide.pathname}/opengraph-image`);
    expect(article.dateModified).toBe(miningGuideReviewedAt);
    expect(article.dateModified).toBe(document.querySelector("time")?.getAttribute("datetime"));
    expect(article.citation).toEqual(guide.sources);
    expect(breadcrumbs.itemListElement.at(-1).item).toBe(article.mainEntityOfPage);
    for (const source of guide.sources) expect(screen.getByText(source)).toBeVisible();
    for (const link of screen.getAllByRole("link")) {
      expect(new URL(link.getAttribute("href")!, siteConfig.url).origin).toBe(siteConfig.url);
    }
    expect(screen.getAllByRole("button", { name: /^Enlarge screenshot/ })).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Inventory Plan" })).toHaveAttribute("href", `/?guide_source=${guide.id}#inventory`);
    const contents = screen.getByRole("navigation", { name: "On this page" });
    for (const link of within(contents).getAllByRole("link")) {
      expect(document.getElementById(link.getAttribute("href")!.slice(1))).not.toBeNull();
    }
  });

  it.each(miningGuidePresets)("opens the existing $label as a complete legal Java plan", async (preset) => {
    render(<Page />);
    const link = screen.getByRole("link", { name: `Load ${preset.label}` });
    const url = new URL(link.getAttribute("href")!, siteConfig.url);
    expect(url.pathname).toBe("/");
    expect(url.searchParams.get("guide_source")).toBe(guide.id);
    expect(url.searchParams.get("preset_id")).toBe(preset.id);
    expect(url.hash).toMatch(/^#plan=v1\./u);
    const decoded = decodePlanState(url.hash.slice("#plan=".length), createCatalogSnapshot());
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) throw new Error(decoded.error);
    expect(decoded.state).toEqual({ ...preset.state, gameVersion: DEFAULT_GAME_VERSION });
    const request = planStateToSolveRequest(decoded.state);
    expect(request.gameVersion).toBe(DEFAULT_GAME_VERSION);
    expect(request.target.priorWork).toBe(0);
    expect(request.sacrifices).toHaveLength(4);
    expect(request.sacrifices.every((book) => book.priorWork === 0 && book.enchantments.length === 1)).toBe(true);
    const result = await solve(request);
    expect(result.status).toBe("success");
    if (result.status !== "success") throw new Error("The guide preset must solve.");
    expect(result.quality).toBe("exact-optimal");
    expect(result.legalInSurvival).toBe(true);
    expect(result.highestStepCost).toBeLessThan(40);
    expect(result.steps.at(-1)?.result.enchantments).toEqual([...preset.state.enchantments].sort((a, b) => a.enchantmentId.localeCompare(b.enchantmentId)));
    expect(result.steps.at(-1)?.result.enchantments.some(({ enchantmentId }) => enchantmentId === (preset.id === "fortune_pickaxe" ? "silk_touch" : "fortune"))).toBe(false);
  });
});

describe("mining guide factual and calculation contracts", () => {
  it.each(freshPickaxeExamples)("reproduces the printed $presetId costs and book directions with the real solver", async (example) => {
    const preset = miningGuidePresets.find(({ id }) => id === example.presetId)!;
    const result = await solve(planStateToSolveRequest(preset.state));
    if (result.status !== "success") throw new Error("The printed example must solve.");
    expect({ totalLevels: result.totalLevels, highestStepCost: result.highestStepCost, finalPriorWork: result.finalPriorWork }).toEqual({
      totalLevels: example.totalLevels, highestStepCost: example.highestStepCost, finalPriorWork: example.finalPriorWork,
    });
    expect(result.steps.map(({ levelCost }) => levelCost)).toEqual(example.steps.map(({ cost }) => cost));
    expect(result.steps.map(({ result }) => result.priorWork)).toEqual(example.steps.map(({ resultPriorWork }) => resultPriorWork));
    expect(result.steps[1].left.enchantments).toEqual([{ enchantmentId: "unbreaking", level: 3 }]);
    expect(result.steps[1].right.enchantments).toEqual([{ enchantmentId: "mending", level: 1 }]);
    expect(result.steps[0].right.enchantments[0].enchantmentId).toBe(example.presetId === "fortune_pickaxe" ? "fortune" : "efficiency");
    expect(result.steps.at(-1)?.right.enchantments[0].enchantmentId).toBe(example.presetId === "fortune_pickaxe" ? "efficiency" : "silk_touch");
  });

  it("compares the drops and tool tiers of all 20 blocks with clickable goals", () => {
    render(<SilkTouchVsFortunePage />);
    const chooser = screen.getByRole("combobox", { name: "Block to mine" });
    expect(within(chooser).getAllByRole("option")).toHaveLength(20);
    const result = within(document.getElementById("pickaxe-plans")!);
    expect(result.getByText("1–4 diamonds")).toBeVisible();
    expect(result.getByText(/40% chance to drop just one/)).toBeVisible();
    fireEvent.click(result.getByRole("button", { name: "Intact ore" }));
    expect(result.getByRole("heading", { name: "Use Silk Touch I" })).toBeVisible();
    fireEvent.change(chooser, { target: { value: "Ancient debris" } });
    expect(result.getByText("Diamond or netherite")).toBeVisible();
    expect(result.getByRole("heading", { name: "Either pickaxe works" })).toBeVisible();
    fireEvent.change(chooser, { target: { value: "Blue ice" } });
    expect(result.getByText("No ice block")).toBeVisible();
    expect(result.getByRole("heading", { name: "Use Silk Touch I" })).toBeVisible();
    fireEvent.change(chooser, { target: { value: "Stone" } });
    fireEvent.click(result.getByRole("button", { name: "Cobblestone" }));
    expect(result.getByRole("heading", { name: "Use a plain pickaxe" })).toBeVisible();
    fireEvent.change(chooser, { target: { value: "Nether gold ore" } });
    expect(result.getByText("2–24 gold nuggets")).toBeVisible();
    fireEvent.click(result.getByRole("button", { name: "Gold ingot" }));
    expect(result.getByText(/worth nine nuggets/)).toBeVisible();
    const ores = screen.getByRole("table", { name: "Silk Touch versus Fortune ore drops" });
    expect(within(ores).getByRole("row", { name: /Redstone ore/ })).toHaveTextContent("4–8 redstone dust");
    expect(within(ores).getByRole("row", { name: /Copper ore/ })).toHaveTextContent("2–20 raw copper");
    fireEvent.click(screen.getByText(/See ice, stone/));
    const blocks = screen.getByRole("table", { name: "Silk Touch versus Fortune block drops" });
    expect(within(blocks).getByRole("row", { name: /Blue ice/ })).toHaveTextContent("No ice block");
    expect(within(blocks).getByRole("row", { name: /Amethyst cluster/ })).toHaveTextContent("4, 8, 12 or 16 shards");
  });

  it("answers the first-tool and shovel questions without changing pickaxe drops", () => {
    render(<SilkTouchVsFortunePage />);
    expect(document.querySelector(".page-lede")).toHaveTextContent("You can’t put both on one Survival pickaxe");
    const table = within(screen.getByRole("table", { name: "Shovel drops in Java Survival" }));
    expect(table.getByRole("row", { name: /Gravel/ })).toHaveTextContent("1 flint");
    expect(table.getByRole("row", { name: /Grass block/ })).toHaveTextContent("1 dirt");
    expect(table.getByRole("row", { name: /Clay block/ })).toHaveTextContent("4 clay balls");
    expect(screen.getByRole("link", { name: /9 × 9 ice brick base/ })).toHaveAttribute("href", "/minecraft-packed-ice-bricks#tree-base");
  });

  it("distinguishes individual book charges, fresh-order totals, experience, and prior work", () => {
    render(<PickaxeEnchantmentsPage />);
    expect(document.querySelector(".page-lede")).toHaveTextContent(/6 possible enchantments.*Use 4.*maximum is 5/);
    expect(screen.getByRole("link", { name: "enchanting table" })).toHaveAttribute("href", "/minecraft-enchanting-table-calculator#item=pickaxe&material=diamond&shelves=15&slot=3");
    const table = screen.getByRole("table", { name: "Pickaxe enchantment maximum levels and fresh-book costs" });
    for (const row of ["Efficiency V", "Unbreaking III", "Mending I", "Fortune III", "Silk Touch I", "Curse of Vanishing I"]) {
      expect(within(table).getByRole("row", { name: new RegExp(`^${row}`, "u") })).toBeVisible();
    }
    expect(screen.getByText(/five including Curse of Vanishing/)).toBeVisible();
    expect(screen.getByText(/23 levels for Fortune or 21 for Silk Touch/)).toBeVisible();
    expect(screen.getByText(/a 39-level operation is legal/)).toHaveTextContent("40 or more triggers Too Expensive");
    expect(screen.getByText(/Two fresh Efficiency IV books/)).toHaveTextContent("costs 6 levels");
  });

  it("tracks two independent anvil checklists and resets only the active one", () => {
    render(<PickaxeEnchantmentsPage />);
    expect(screen.getByRole("status")).toHaveTextContent("0/4 done · 23 levels left");
    const first = screen.getByRole("checkbox", { name: /Step 1.*Fortune III book.*6 levels/ });
    fireEvent.click(first);
    expect(screen.getByRole("status")).toHaveTextContent("1/4 done · 17 levels left");
    fireEvent.click(screen.getByRole("button", { name: /^Silk Touch I/ }));
    expect(screen.getByRole("status")).toHaveTextContent("0/4 done · 21 levels left");
    expect(screen.getByRole("checkbox", { name: /Step 1.*Efficiency V book.*5 levels/ })).not.toBeChecked();
    for (const check of screen.getAllByRole("checkbox")) fireEvent.click(check);
    expect(screen.getByRole("status")).toHaveTextContent("4/4 done · Pickaxe ready");
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("status")).toHaveTextContent("0/4 done · 21 levels left");
    fireEvent.click(screen.getByRole("button", { name: /^Fortune III/ }));
    expect(first).toBeChecked();
    expect(screen.getByRole("status")).toHaveTextContent("1/4 done · 17 levels left");
  });
});
