import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PackedIceBricksPage, { metadata } from "@/app/minecraft-packed-ice-bricks/page";
import { loadoutPresets } from "@/content/loadout-presets";
import { solve } from "@/domain/enchanting/solver";
import { decodePlanState, planStateToSolveRequest } from "@/lib/share-state";
import { createCatalogSnapshot } from "@/workers/protocol";

afterEach(cleanup);

describe("Packed Ice guide integration", () => {
  it("loads the existing Silk Touch build as a valid, legal Java calculator plan", async () => {
    render(<PackedIceBricksPage />);
    const href = screen.getByRole("link", { name: "Load Silk Touch Pickaxe" }).getAttribute("href");
    const planUrl = new URL(href!, "https://enchantmentcalculator.com");
    expect(planUrl.pathname).toBe("/");
    expect(planUrl.hash).toMatch(/^#plan=v1\./u);
    expect(planUrl.searchParams.get("guide_source")).toBe("packed_ice");
    expect(planUrl.searchParams.get("preset_id")).toBe("silk_touch_pickaxe");
    const decoded = decodePlanState(planUrl.hash.slice("#plan=".length), createCatalogSnapshot());
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) throw new Error(decoded.error);
    expect(decoded.state).toEqual({ ...loadoutPresets.find(({ id }) => id === "silk_touch_pickaxe")?.state, gameVersion: "26.3" });
    const result = await solve(planStateToSolveRequest(decoded.state));
    expect(result.status).toBe("success");
    if (result.status !== "success") throw new Error("The gathering preset must solve.");
    expect(result.quality).toBe("exact-optimal");
    expect(result.highestStepCost).toBeLessThan(40);
  });

  it("gives the same checked recipes for stable Java and Bedrock without upgrading the calculator", () => {
    const { container } = render(<PackedIceBricksPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText("Java 26.4", { exact: true })).toBeVisible();
    expect(screen.getByText("Bedrock 26.70", { exact: true })).toBeVisible();
    const nav = screen.getByRole("navigation", { name: "Recipe shortcuts" });
    for (const [label, target] of [["Crafting table", "#recipes"], ["Stonecutter", "#stonecutter"], ["Silk Touch rules", "#gathering"]]) {
      expect(within(nav).getByRole("link", { name: label })).toHaveAttribute("href", target);
      expect(container.querySelector(target)).not.toBeNull();
    }
    expect(screen.getByRole("list", { name: "Packed Ice crafting recipes" })).toBeVisible();
    const stonecutter = screen.getByRole("table", { name: "Outputs per stonecutter input" });
    const brick = within(stonecutter).getByRole("row", { name: /^Bricks /u });
    const slab = within(stonecutter).getByRole("row", { name: /^Slabs /u });
    expect(within(brick).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["1", "Not available"]);
    expect(within(slab).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["2", "2"]);
    expect(screen.getByText(/The calculator uses Java Edition 26.3 anvil rules/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Mojang: Java 26.4" })).toHaveAttribute("href", "https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4");
    expect(screen.getByRole("link", { name: "Mojang: Bedrock recipe data (1.26.70.3)" })).toHaveAttribute("href", "https://github.com/Mojang/bedrock-samples/tree/8f675ac1018d3c170a8cc1027421275c7867ad2b/behavior_pack/recipes");
    expect(container).not.toHaveTextContent(/snapshot|preview/i);
  });

  it("publishes its own canonical, share card, and matching article and breadcrumb data", () => {
    expect(metadata).toMatchObject({
      alternates: { canonical: "/minecraft-packed-ice-bricks" },
      robots: { index: true, follow: true },
      openGraph: { type: "article", url: "/minecraft-packed-ice-bricks" },
      twitter: { card: "summary_large_image" },
    });
    render(<PackedIceBricksPage />);
    const schema = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!);
    const article = schema["@graph"].find((node: { "@type": string }) => node["@type"] === "Article");
    expect(article.mainEntityOfPage).toBe("https://enchantmentcalculator.com/minecraft-packed-ice-bricks");
    expect(article.dateModified).toBe(document.querySelector("time")?.getAttribute("datetime"));
    const breadcrumbs = schema["@graph"].find((node: { "@type": string }) => node["@type"] === "BreadcrumbList");
    expect(breadcrumbs.itemListElement.at(-1).item).toBe(article.mainEntityOfPage);
  });
});
