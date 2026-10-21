import { cleanup, render, screen } from "@testing-library/react";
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

  it("keeps test-version content separate from the calculator's supported ruleset", () => {
    render(<PackedIceBricksPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("table", { name: "Packed Ice crafting recipes" })).toBeVisible();
    expect(screen.getByText(/The calculator uses Java Edition 26.3 anvil rules/)).toBeVisible();
    expect(screen.getByText(/not part of Java 26.3 stable/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Mojang: Java 26.4 Snapshot 5" })).toHaveAttribute("href", "https://www.minecraft.net/en-us/article/minecraft-26-4-snapshot-5");
    expect(screen.getByRole("link", { name: "Mojang: Bedrock Preview 26.70.21" })).toHaveAttribute("href", "https://www.minecraft.net/en-us/article/minecraft-preview-26-70-21");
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
