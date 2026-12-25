import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PackedIceBricksPage, { metadata } from "@/app/minecraft-packed-ice-bricks/page";
import { loadoutPresets } from "@/content/loadout-presets";
import { solve } from "@/domain/enchanting/solver";
import { iceMaterials } from "@/features/recipes/ice-materials";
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
    expect(decoded.state).toEqual({ ...loadoutPresets.find(({ id }) => id === "silk_touch_pickaxe")?.state, gameVersion: "26.4.1" });
    const result = await solve(planStateToSolveRequest(decoded.state));
    expect(result.status).toBe("success");
    if (result.status !== "success") throw new Error("The gathering preset must solve.");
    expect(result.quality).toBe("exact-optimal");
    expect(result.highestStepCost).toBeLessThan(40);
  });

  it("gives stable Java and Bedrock recipes and scopes the anvil costs to Java", () => {
    const { container } = render(<PackedIceBricksPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText("Java 26.4", { exact: true })).toBeVisible();
    expect(screen.getByText("Bedrock 26.70", { exact: true })).toBeVisible();
    const nav = screen.getByRole("navigation", { name: "Recipe shortcuts" });
    for (const [label, target] of [["Crafting table", "#recipes"], ["Stonecutter", "#stonecutter"], ["Silk Touch rules", "#gathering"]]) {
      expect(within(nav).getByRole("link", { name: label })).toHaveAttribute("href", target);
      expect(container.querySelector(target)).not.toBeNull();
    }
    const recipes = screen.getByRole("list", { name: "Packed Ice crafting recipes" });
    const [packed, bricks] = within(recipes).getAllByRole("listitem");
    expect(packed).toHaveTextContent("9 regular Ice · 3 × 3 square");
    expect(packed).toHaveTextContent("Makes 1");
    expect(bricks).toHaveTextContent("4 Packed Ice · 2 × 2 square");
    expect(bricks).toHaveTextContent("Makes 4");
    expect(screen.getByRole("link", { name: "Silk Touch pickaxe" })).toHaveAttribute("href", "#pickaxe-plan");
    const stonecutter = screen.getByRole("table", { name: "Outputs per stonecutter input" });
    const brick = within(stonecutter).getByRole("row", { name: /^Bricks /u });
    const slab = within(stonecutter).getByRole("row", { name: /^Slabs /u });
    expect(within(brick).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["1", "Not available"]);
    expect(within(slab).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["2", "2"]);
    expect(screen.getByText(/The calculator uses Java Edition 26\.4\.1 anvil rules/)).toBeVisible();
    expect(container.querySelector('a[href^="http"]')).toBeNull();
    expect(screen.getByRole("region", { name: "Sources and version checks" })).toHaveTextContent("Bedrock 1.26.70.3");
    expect(screen.getByRole("button", { name: "Enlarge screenshot of Silk Touch" })).toBeVisible();
  });

  it("calculates complete crafting batches, including leftover upstream ingredients", () => {
    expect(iceMaterials("stairs", 64)).toMatchObject({ table: 96, cutter: 64, saved: 32, tableIce: 864, cutterIce: 576 });
    expect(iceMaterials("bricks", 5)).toMatchObject({ table: 8, cutter: 5, saved: 3, tableIce: 72, cutterIce: 45 });
    expect(iceMaterials("slabs", 7)).toMatchObject({ table: 8, cutter: 4, cutterSpare: 1, tableIce: 72, cutterIce: 36 });
    expect(iceMaterials("walls", 12)).toMatchObject({ table: 12, cutter: 12, saved: 0 });
    expect(iceMaterials("chiseled", 1)).toMatchObject({
      table: 4, cutter: 1, saved: 3,
      steps: [
        { consumed: 4, made: 4, spare: 1 },
        { consumed: 3, made: 6, spare: 4 },
        { consumed: 2, made: 1, spare: 0 },
      ],
    });
    for (const invalid of [NaN, Infinity, 2.5, 0, -1, 100000]) expect(iceMaterials("walls", invalid)).toBeNull();
  });

  it("counts stacks and fills the 9 × 9 base from full batches or individual cuts", () => {
    const { container } = render(<PackedIceBricksPage />);
    const tool = within(container.querySelector<HTMLElement>('[data-guide-tool="ice-materials"]')!);
    expect(tool.getByRole("button", { name: "Packed Ice Bricks" })).toHaveAttribute("aria-pressed", "true");
    expect(tool.getAllByText("1 stack")).toHaveLength(2);
    expect(tool.getAllByText("9 stacks")).toHaveLength(2);
    fireEvent.click(tool.getByRole("button", { name: "Packed Ice Brick Slabs" }));
    fireEvent.click(tool.getByRole("button", { name: "Calculate 81 bricks" }));
    const bricks = tool.getByRole("button", { name: "Packed Ice Bricks" });
    expect(bricks).toHaveAttribute("aria-pressed", "true");
    expect(bricks).toHaveFocus();
    expect(tool.getByRole("spinbutton", { name: "Quantity" })).toHaveValue(81);
    const [table, cutter] = tool.getAllByRole("definition");
    expect(table).toHaveTextContent("84");
    expect(table).toHaveTextContent("1 stack + 20");
    expect(table).toHaveTextContent("or 756 regular Ice");
    expect(table).toHaveTextContent("11 stacks + 52");
    expect(cutter).toHaveTextContent("81");
    expect(cutter).toHaveTextContent("1 stack + 17");
    expect(cutter).toHaveTextContent("or 729 regular Ice");
    expect(cutter).toHaveTextContent("11 stacks + 25");
    expect(tool.getByText("(3 spare)")).toBeVisible();
    fireEvent.click(tool.getByRole("button", { name: "1" }));
    expect(cutter).toHaveTextContent("or 9 regular Ice");
    expect(cutter).not.toHaveTextContent("stack");
  });

  it("updates totals and removes stale savings when a player edits an invalid quantity", () => {
    const { container } = render(<PackedIceBricksPage />);
    const tool = within(container.querySelector<HTMLElement>('[data-guide-tool="ice-materials"]')!);
    fireEvent.click(tool.getByRole("button", { name: "Packed Ice Brick Stairs" }));
    expect(tool.getByText("Save 32 Packed Ice with a stonecutter")).toBeVisible();
    fireEvent.click(tool.getByRole("button", { name: "Packed Ice Brick Slabs" }));
    fireEvent.click(tool.getByRole("button", { name: "1" }));
    expect(tool.getByText("Stonecutting leaves one extra slab.")).toBeVisible();
    expect(tool.getByText("Save 3 Packed Ice with a stonecutter")).toBeVisible();
    const field = tool.getByRole("spinbutton", { name: "Quantity" });
    fireEvent.change(field, { target: { value: "2.5" } });
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(tool.queryByText(/Save 3/)).toBeNull();
    expect(tool.getByText(/Enter a whole number/)).toBeVisible();
    fireEvent.change(field, { target: { value: "24" } });
    expect(tool.getByText(/Both methods/)).toBeVisible();
  });

  it("publishes its own canonical, share card, and matching article and breadcrumb data", () => {
    expect(metadata).toMatchObject({
      title: { absolute: "Minecraft Packed Ice Bricks Recipe & Ice Calculator" },
      description: expect.stringContaining("stacks of regular Ice or Packed Ice"),
      alternates: { canonical: "/minecraft-packed-ice-bricks" },
      robots: { index: true, follow: true },
      openGraph: { type: "article", url: "/minecraft-packed-ice-bricks" },
      twitter: { card: "summary_large_image" },
    });
    render(<PackedIceBricksPage />);
    const schema = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!);
    const article = schema["@graph"].find((node: { "@type": string }) => node["@type"] === "Article");
    expect(article.mainEntityOfPage).toBe("https://enchantmentcalculator.com/minecraft-packed-ice-bricks");
    expect(article.citation).toContain("https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4");
    expect(article.citation).toContain("https://github.com/Mojang/bedrock-samples/tree/8f675ac1018d3c170a8cc1027421275c7867ad2b/behavior_pack/recipes");
    expect(article.dateModified).toBe(document.querySelector("time")?.getAttribute("datetime"));
    const breadcrumbs = schema["@graph"].find((node: { "@type": string }) => node["@type"] === "BreadcrumbList");
    expect(breadcrumbs.itemListElement.at(-1).item).toBe(article.mainEntityOfPage);
  });
});
