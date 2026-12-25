import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import EnchantmentReferencePage, {
  metadata,
} from "@/app/minecraft-enchantments/page";
import LicensesPage from "@/app/licenses/page";
import { createCatalogSnapshot } from "@/workers/protocol";
import { decodePlanState } from "@/lib/share-state";
import { tableCandidates } from "@/domain/table/rules";

afterEach(() => cleanup());

describe("enchantment reference hub", () => {
  it("publishes an indexable, source-dated reference page", () => {
    expect(metadata).toMatchObject({
      title: {
        absolute: "Minecraft Enchantments List – All 43 Effects & Max Levels",
      },
      alternates: { canonical: "/minecraft-enchantments" },
      robots: { index: true, follow: true },
      openGraph: {
        type: "website",
        url: "/minecraft-enchantments",
        title: "Minecraft Enchantments List – All 43 Effects & Max Levels",
      },
      twitter: {
        card: "summary_large_image",
        title: "Minecraft Enchantments List – All 43 Effects & Max Levels",
      },
    });

    render(<EnchantmentReferencePage />);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Minecraft Enchantments List",
      }),
    ).toBeVisible();
    expect(screen.getByText("43 enchantments")).toBeVisible();
    expect(screen.getByText("26 item groups")).toBeVisible();
    expect(screen.getByText(/Verified December 22, 2026/i)).toBeVisible();
    expect(screen.getByText("Java 26.4.1")).toBeVisible();
    expect(screen.getByRole("link", { name: "Check enchanting table odds" }))
      .toHaveAttribute("href", "/minecraft-enchanting-table-calculator");
    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).toMatch(/^(?:\/(?!\/)|#)/u);
    }
  });

  it("matches the A–Z list to its structured data and searches the visible effects", async () => {
    const user = userEvent.setup();
    render(<EnchantmentReferencePage />);
    const ledger = within(screen.getByTestId("enchantment-ledger"));
    const entries = ledger.getAllByRole("article");
    const names = entries.map(row => within(row).getByRole("heading").textContent!);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
    expect(names.slice(4, 7)).toEqual(["Channeling", "Curse of Binding", "Curse of Vanishing"]);
    for (const row of entries) expect(row.querySelector("header p")?.textContent?.trim()).toBeTruthy();
    const schemaBase = "https://enchantmentcalculator.com/minecraft-enchantments";
    const schema = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(schema.itemListElement).toEqual(entries.map((row, i) => ({
      "@type": "ListItem", position: i + 1, name: names[i], url: `${schemaBase}#${row.id}`,
    })));
    await user.type(screen.getByRole("searchbox"), "underwater");
    expect(ledger.getAllByRole("heading").map(h => h.textContent))
      .toEqual(["Aqua Affinity", "Depth Strider", "Respiration"]);
    await user.click(screen.getByRole("button", { name: "Boots" }));
    expect(ledger.getAllByRole("heading")).toHaveLength(1);
    expect(ledger.getByRole("heading", { name: "Depth Strider" })).toBeVisible();
  });

  it("uses actual first-draw candidates for the weight example", () => {
    render(<EnchantmentReferencePage />);
    const choices = tableCandidates("pickaxe", 30);
    expect(choices.map(({ id, level, weight }) => [id, level, weight])).toEqual([
      ["efficiency", 3, 10], ["fortune", 2, 2], ["silk_touch", 1, 1], ["unbreaking", 3, 5],
    ]);
    const total = choices.reduce((sum, row) => sum + row.weight, 0);
    expect(screen.getByText(`2 in ${total}`)).toBeVisible();
    expect(screen.getByText(`1 in ${total}`)).toBeVisible();
    expect(screen.getByRole("link", { name: "enchantment weight" })).toHaveAttribute("href", "#enchantment-weight");
    expect(document.getElementById("enchantment-weight")).toBeVisible();
  });

  it("puts catalog lookup before ready-made work orders", () => {
    render(<EnchantmentReferencePage />);
    const catalog = screen
      .getByRole("heading", { name: "Find the right enchantment" })
      .closest("section");
    const presets = screen
      .getByRole("heading", { name: "Start from a proven build" })
      .closest("section");

    expect(catalog).not.toBeNull();
    expect(presets).not.toBeNull();
    const relation = catalog?.compareDocumentPosition(presets as Node) ?? 0;
    expect(relation & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("filters the ledger by search, item, and incompatibility", async () => {
    const user = userEvent.setup();
    render(<EnchantmentReferencePage />);

    const ledger = screen.getByTestId("enchantment-ledger");
    expect(within(ledger).getAllByRole("article")).toHaveLength(43);

    await user.type(screen.getByRole("searchbox", { name: "Search enchantments" }), "mend");
    expect(within(ledger).getAllByRole("article")).toHaveLength(1);
    expect(within(ledger).getByRole("heading", { name: "Mending" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Filter by item" }), "bow");
    expect(within(ledger).getByRole("heading", { name: "Power" })).toBeVisible();
    expect(within(ledger).queryByRole("heading", { name: "Density" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "Has conflicts only" }));
    expect(within(ledger).getByRole("heading", { name: "Infinity" })).toBeVisible();
    expect(within(ledger).queryByRole("heading", { name: "Power" })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/of 43 enchantments/i);
  });

  it("distinguishes direct rolls from anvil transfers for the selected item", async () => {
    const user = userEvent.setup();
    render(<EnchantmentReferencePage />);
    const chooseItem = screen.getByRole("combobox", { name: "Filter by item" });
    const source = screen.getByRole("combobox", { name: "Filter by availability" });
    const ledger = within(screen.getByTestId("enchantment-ledger"));
    await user.click(screen.getByRole("button", { name: "Boots" }));
    expect(chooseItem).toHaveValue("boots");
    const thorns = ledger.getByRole("button", { name: "Thorns" });
    expect(thorns.closest("article")).toHaveTextContent("Book via anvil");
    await user.click(thorns);
    expect(thorns).toHaveAttribute("aria-expanded", "true");
    expect(thorns.closest("article")).toHaveTextContent(/Direct at the table Chestplate/);
    await user.selectOptions(source, "table");
    expect(ledger.queryByRole("heading", { name: "Thorns" })).toBeNull();
    expect(ledger.getByRole("heading", { name: "Feather Falling" })).toBeVisible();
    await user.selectOptions(chooseItem, "chestplate");
    expect(ledger.getByRole("heading", { name: "Thorns" })).toBeVisible();
    await user.selectOptions(chooseItem, "axe");
    expect(ledger.queryByRole("heading", { name: "Sharpness" })).toBeNull();
    await user.selectOptions(source, "book");
    expect(ledger.getByRole("heading", { name: "Sharpness" })).toBeVisible();
    expect(ledger.queryByRole("heading", { name: "Efficiency" })).toBeNull();
    await user.selectOptions(chooseItem, "elytra");
    expect(ledger.getByRole("heading", { name: "Unbreaking" })).toBeVisible();
    await user.selectOptions(source, "table");
    expect(screen.getByText(/Elytra cannot go on an enchanting table/)).toBeVisible();
    expect(screen.queryByRole("link", { name: "Check enchanting table odds" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Show all for Elytra" }));
    expect(chooseItem).toHaveValue("elytra");
    expect(source).toHaveValue("all");
    expect(screen.getByRole("heading", { name: "Unbreaking" })).toBeVisible();
  });

  it("promotes matching plans, forwards the item to odds and excludes irrelevant conflicts", async () => {
    const user = userEvent.setup();
    render(<EnchantmentReferencePage />);
    await user.click(screen.getByRole("button", { name: "Trident" }));
    const suggestions = within(screen.getByRole("complementary", { name: "Anvil builds for this item" }));
    expect(suggestions.getAllByRole("link")).toHaveLength(2);
    expect(suggestions.getByRole("link", { name: "Load Riptide Trident in calculator" }))
      .toHaveAttribute("href", expect.stringContaining("preset_id=riptide_trident"));
    expect(screen.getAllByRole("link", { name: /Load .* in calculator/ })).toHaveLength(10);
    expect(screen.getByRole("link", { name: "Check enchanting table odds" }))
      .toHaveAttribute("href", "/minecraft-enchanting-table-calculator#item=trident");
    await user.click(screen.getByRole("checkbox", { name: "Has conflicts only" }));
    const ledger = within(screen.getByTestId("enchantment-ledger"));
    expect(ledger.getByRole("heading", { name: "Riptide" }).closest("article"))
      .toHaveTextContent("Channeling, Loyalty");
    expect(ledger.queryByRole("heading", { name: "Impaling" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.queryByRole("complementary", { name: "Anvil builds for this item" })).toBeNull();
    expect(ledger.getAllByRole("article")).toHaveLength(43);
  });

  it("provides solver-valid calculator links for ready-made builds", () => {
    render(<EnchantmentReferencePage />);
    const link = screen.getByRole("link", { name: "Load Maxed Sword in calculator" });
    const href = link.getAttribute("href");
    const planUrl = new URL(href!, "https://enchantmentcalculator.com");
    expect(planUrl.hash).toMatch(/^#plan=v1\./u);
    expect(planUrl.searchParams.get("guide_source")).toBe("enchantments_reference");
    expect(planUrl.searchParams.get("preset_id")).toBe("maxed_sword");

    const encoded = href?.split("#plan=")[1] ?? "";
    const decoded = decodePlanState(encoded, createCatalogSnapshot());
    expect(decoded.ok).toBe(true);
    if (!decoded.ok || decoded.state.plannerMode !== "quick") return;
    expect(decoded.state.targetItemId).toBe("sword");
    expect(decoded.state.enchantments).toHaveLength(7);
  });
});

describe("static legal content", () => {
  it("renders the license without runtime filesystem access", () => {
    const output = LicensesPage();
    expect(output).not.toBeInstanceOf(Promise);
    if (output instanceof Promise) return;
    render(output);
    expect(screen.getByRole("heading", { name: "Open Source Licenses" })).toBeVisible();
    expect(screen.getByText(/Copyright \(c\) 2021 Cal Henderson/i)).toBeVisible();
  });
});
