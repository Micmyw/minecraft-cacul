import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PickaxeEnchantmentsPage, { metadata as pickaxeMetadata } from "@/app/minecraft-pickaxe-enchantments/page";
import SilkTouchVsFortunePage, { metadata as silkTouchMetadata } from "@/app/minecraft-silk-touch-vs-fortune/page";
import { freshPickaxeExamples, miningGuidePresets, pickaxeGuide, silkTouchGuide } from "@/content/mining-guides";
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
        url: guide.pathname, modifiedTime: "2026-10-21",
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
    expect(article.dateModified).toBe("2026-10-21");
    expect(article.dateModified).toBe(document.querySelector("time")?.getAttribute("datetime"));
    expect(article.citation).toEqual(guide.sources.map(({ href }) => href));
    expect(breadcrumbs.itemListElement.at(-1).item).toBe(article.mainEntityOfPage);
    for (const source of guide.sources) {
      expect(screen.getByRole("link", { name: source.label })).toHaveAttribute("href", source.href);
    }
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
    expect(request.gameVersion).toBe("26.3");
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

  it("explains eligible drops without promising a fixed Fortune yield", () => {
    render(<SilkTouchVsFortunePage />);
    const table = screen.getByRole("table", { name: "Silk Touch versus Fortune block drops" });
    expect(within(table).getByRole("row", { name: /Ice, Packed Ice, and Blue Ice/ })).toHaveTextContent("No ice block drop");
    expect(within(table).getByRole("row", { name: /Ancient Debris/ })).toHaveTextContent("Fortune does not multiply it");
    expect(screen.getByText(/it does not guarantee three diamonds per ore/)).toBeVisible();
    expect(screen.getByText(/Bedrock costs and snapshot behavior were not independently verified/)).toBeVisible();
  });

  it("distinguishes individual book charges, fresh-order totals, experience, and prior work", () => {
    render(<PickaxeEnchantmentsPage />);
    const table = screen.getByRole("table", { name: "Pickaxe enchantment maximum levels and fresh-book costs" });
    for (const row of ["Efficiency V", "Unbreaking III", "Mending I", "Fortune III", "Silk Touch I"]) {
      expect(within(table).getByRole("row", { name: new RegExp(`^${row}`, "u") })).toBeVisible();
    }
    expect(screen.getByText(/23 and 21 are sums of anvil level charges, not XP points/)).toBeVisible();
    expect(screen.getByText(/a step costing 39 levels is allowed; a step costing 40 or more is Too Expensive/)).toBeVisible();
    expect(screen.getByText(/an Efficiency V book made by combining two Efficiency IV books is not a fresh Efficiency V book/)).toBeVisible();
    expect(screen.getByRole("table", { name: "Fortune pickaxe fresh-book anvil order" })).toHaveTextContent("6 levels");
    expect(screen.getByRole("table", { name: "Silk Touch pickaxe fresh-book anvil order" })).toHaveTextContent("5 levels");
  });
});
