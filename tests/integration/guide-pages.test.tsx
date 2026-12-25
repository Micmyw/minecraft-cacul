import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import TooExpensivePage, {
  metadata as tooExpensiveMetadata,
} from "@/app/minecraft-anvil-too-expensive/page";
import PriorWorkPage, {
  metadata as priorWorkMetadata,
} from "@/app/minecraft-prior-work-penalty/page";
import { metadata as homeMetadata } from "@/app/page";
import sitemap from "@/app/sitemap";
import { SiteFooter } from "@/components/site-footer";
import AboutPage from "@/app/about/page";
import EnchantmentReferencePage, { metadata as referenceMetadata } from "@/app/minecraft-enchantments/page";
import { getExamplePlan } from "@/features/planner/example-plans";
import { decodePlanState } from "@/lib/share-state";
import { createCatalogSnapshot } from "@/workers/protocol";

afterEach(() => cleanup());

describe("guide page SEO and content contracts", () => {
  it("publishes the Java 26.4.1 default while explaining legacy support", () => {
    expect(referenceMetadata.description).toContain("Java 26.4.1");
    render(<EnchantmentReferencePage />);
    expect(screen.getAllByText(/Java 26\.4\.1 is the default/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/26\.2 links and saved drafts/i)).toBeInTheDocument();
  });

  it("renders the complete Prior Work Penalty guide contract", () => {
    expect(priorWorkMetadata).toMatchObject({
      title: { absolute: "Minecraft Prior Work Penalty Calculator & Grindstone Reset" },
      description:
        "Check each anvil slot with a rename preview in Minecraft Java. See how disenchanting resets prior work, which enchantments you lose and what curses cost.",
      alternates: { canonical: "/minecraft-prior-work-penalty" },
      robots: { index: true, follow: true },
      openGraph: {
        title: "Minecraft Prior Work Penalty Calculator & Grindstone Reset",
        url: "/minecraft-prior-work-penalty",
      },
      twitter: { title: "Minecraft Prior Work Penalty Calculator & Grindstone Reset" },
    });
    render(<PriorWorkPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Minecraft Prior Work Penalty" })).toBeVisible();
    expect(screen.getByText("penalty = 2^priorWork − 1")).toBeVisible();
    const table = screen.getByRole("table", { name: "Prior-work penalty values" });
    expect(within(table).getAllByRole("row")).toHaveLength(8);
    expect(within(table).getByRole("row", { name: "0 0 1" })).toBeVisible();
    expect(within(table).getByRole("row", { name: "5 31 32" })).toBeVisible();
    expect(within(table).getByRole("row", { name: "6 63 39" })).toBeVisible();
    expect(screen.getByText(/A grindstone resets an uncursed item/i)).toBeVisible();
    expect(screen.getByRole("link", { name: "removes its enchantments" })).toHaveAttribute("href", "#grindstone-reset");
    const reset = document.getElementById("grindstone-reset");
    expect(reset).toHaveTextContent("grinding a pickaxe with Efficiency V and Mending removes both");
    expect(reset).toHaveTextContent("one remaining curse leaves a 1-level penalty and two leave 3 levels");
    expect(reset).toHaveTextContent("gear with only curses");
    expect(reset).toHaveTextContent("no enchantments gives no grindstone output");
    expect(screen.getByRole("heading", { level: 3, name: "Least total levels" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 3, name: "Preserve future work" })).toBeVisible();
    expect(screen.getByText(/Verified for Java Edition 26\.4\.1 on December 22, 2026/i)).toBeVisible();
    const cta = new URL(screen.getByRole("link", { name: "Open the Minecraft Enchantment Calculator" }).getAttribute("href")!, "https://enchantmentcalculator.com");
    expect(cta.hash).toBe("#calculator");
    expect(cta.searchParams.get("guide_source")).toBe("prior_work");
    expect(screen.getByRole("link", { name: /Too Expensive/i })).toHaveAttribute("href", "/minecraft-anvil-too-expensive");
    expect(document.querySelectorAll("details")).toHaveLength(4);
  });

  it("renders the complete Too Expensive guide contract without claiming every case is fixable", () => {
    expect(tooExpensiveMetadata).toMatchObject({
      title: { absolute: "Minecraft Anvil Too Expensive? Check the Cost & Fix the Order" },
      description:
        "Java Survival blocks anvil merges at 40 levels, even with more XP. Check both slots to see if a fresh book or a different order can save your gear.",
      alternates: { canonical: "/minecraft-anvil-too-expensive" },
      robots: { index: true, follow: true },
      openGraph: {
        title: "Minecraft Anvil Too Expensive? Check the Cost & Fix the Order",
        url: "/minecraft-anvil-too-expensive",
      },
      twitter: { title: "Minecraft Anvil Too Expensive? Check the Cost & Fix the Order" },
    });
    render(<TooExpensivePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Minecraft Anvil Too Expensive" })).toBeVisible();
    expect(screen.getByText(/single anvil operation costs 40 levels or more/i)).toBeVisible();
    expect(screen.getByText("Red level cost").parentElement).toHaveTextContent("Earn the levels shown");
    expect(screen.getByText("Too Expensive").parentElement).toHaveTextContent("both inputs");
    expect(screen.getByText("No result or price").parentElement).toHaveTextContent("compatible enchantment");
    expect(screen.getByRole("link", { name: "boots build" })).toHaveAttribute("href", "/minecraft-boots-enchantments");
    expect(screen.getByText("grindstone reset")).toHaveAttribute("href", "/minecraft-prior-work-penalty#grindstone-reset");
    expect(screen.getByText(/every book merge is blocked/i)).toBeVisible();
    expect(screen.getByText(/Highest optimized step/i)).toBeVisible();
    expect(screen.getByText(/Verified for Java Edition 26\.4\.1 on December 22, 2026/i)).toBeVisible();
    const cta = new URL(screen.getByRole("link", { name: "Open the Minecraft Enchantment Calculator" }).getAttribute("href")!, "https://enchantmentcalculator.com");
    expect(cta.hash).toBe("#calculator");
    expect(cta.searchParams.get("guide_source")).toBe("too_expensive");
    expect(screen.getByRole("link", { name: /Prior Work Penalty/i })).toHaveAttribute("href", "/minecraft-prior-work-penalty");
    expect(document.querySelectorAll("details")).toHaveLength(4);
  });

  it.each([
    { Page: PriorWorkPage, source: "prior_work", preset: "fortune_pickaxe", steps: 4, shot: "inventory" },
    { Page: TooExpensivePage, source: "too_expensive", preset: "survival_boots", steps: 7, shot: "boots-result" },
  ] as const)("opens inventory or the exact $preset example from $source", ({ Page, source, preset, steps, shot }) => {
    render(<Page />);
    const inventory = new URL(screen.getByRole("link", { name: "Check my current gear" }).getAttribute("href")!, window.location.origin);
    expect(inventory.pathname).toBe("/");
    expect(inventory.hash).toBe("#inventory");
    expect(inventory.searchParams.get("guide_source")).toBe(source);
    const plan = new URL(screen.getByRole("link", { name: /Try the .* order/ }).getAttribute("href")!, window.location.origin);
    expect(plan.pathname).toBe("/");
    expect(plan.searchParams.get("guide_source")).toBe(source);
    expect(plan.searchParams.get("preset_id")).toBe(preset);
    expect(plan.hash).toMatch(/^#plan=v1\./);
    expect(decodePlanState(plan.hash.slice(6), createCatalogSnapshot())).toEqual({
      ok: true,
      state: { ...getExamplePlan(preset).state, gameVersion: "26.4.1" },
    });
    const order = screen.getByRole("list", { name: "Optimized anvil steps in slot order" });
    expect(within(order).getAllByRole("listitem")).toHaveLength(steps);
    const viewer = screen.getByRole("button", { name: /Enlarge screenshot/ });
    expect(within(viewer).getByRole("img")).toHaveAttribute("src", `/images/guides/${shot}.png`);
    expect(screen.getAllByRole("link").every((link) => link.getAttribute("href")?.match(/^(?:\/(?!\/)|#)/))).toBe(true);
  });

  it("keeps the homepage title fixed and publishes the reference hub in the sitemap", () => {
    expect(homeMetadata.title).toBe("Minecraft Enchantment Calculator – Best Anvil Order");
    expect(sitemap().map((entry) => entry.url).sort()).toEqual([
      "https://enchantmentcalculator.com",
      "https://enchantmentcalculator.com/about",
      "https://enchantmentcalculator.com/minecraft-prior-work-penalty",
      "https://enchantmentcalculator.com/minecraft-anvil-too-expensive",
      "https://enchantmentcalculator.com/minecraft-enchantments",
      "https://enchantmentcalculator.com/minecraft-packed-ice-bricks",
      "https://enchantmentcalculator.com/minecraft-silk-touch-vs-fortune",
      "https://enchantmentcalculator.com/minecraft-pickaxe-enchantments",
      "https://enchantmentcalculator.com/minecraft-throwing-disc",
      "https://enchantmentcalculator.com/minecraft-enchanting-table-calculator",
      "https://enchantmentcalculator.com/minecraft-sword-enchantments",
      "https://enchantmentcalculator.com/minecraft-boots-enchantments",
      "https://enchantmentcalculator.com/minecraft-infinity-vs-mending",
      "https://enchantmentcalculator.com/minecraft-anvil-challenge",
    ].sort());
  });

  it("adds compact guide links to the existing footer navigation", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: "Prior Work Penalty" })).toHaveAttribute("href", "/minecraft-prior-work-penalty");
    expect(screen.getByRole("link", { name: "Too Expensive" })).toHaveAttribute("href", "/minecraft-anvil-too-expensive");
    expect(screen.getByRole("link", { name: "Enchantments" })).toHaveAttribute("href", "/minecraft-enchantments");
    expect(screen.getByRole("link", { name: "Packed Ice Bricks" })).toHaveAttribute("href", "/minecraft-packed-ice-bricks");
    expect(screen.getByRole("link", { name: "Silk Touch vs Fortune" })).toHaveAttribute("href", "/minecraft-silk-touch-vs-fortune");
    expect(screen.getByRole("link", { name: "Pickaxe Enchantments" })).toHaveAttribute("href", "/minecraft-pickaxe-enchantments");
    expect(screen.getByRole("link", { name: "Throwing Disc" })).toHaveAttribute("href", "/minecraft-throwing-disc");
    expect(screen.getByRole("link", { name: "Enchanting Table" })).toHaveAttribute("href", "/minecraft-enchanting-table-calculator");
    expect(screen.getByRole("link", { name: "Anvil Leaderboard" })).toHaveAttribute("href", "/minecraft-anvil-challenge");
    expect(screen.getByRole("link", { name: "Sword Enchantments" })).toHaveAttribute("href", "/minecraft-sword-enchantments");
    expect(screen.getByRole("link", { name: "Boots Enchantments" })).toHaveAttribute("href", "/minecraft-boots-enchantments");
    expect(screen.getByRole("link", { name: "Infinity vs Mending" })).toHaveAttribute("href", "/minecraft-infinity-vs-mending");
  });

  it("explains planner modes and result qualities as separate capabilities", () => {
    render(<AboutPage />);

    expect(screen.getByRole("heading", { name: "Quick Plan" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Inventory Plan" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Exact Optimal" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Best Found" })).toBeVisible();
  });
});
