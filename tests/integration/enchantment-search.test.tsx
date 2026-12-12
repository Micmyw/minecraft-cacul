import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EnchantmentLevel } from "@/domain/enchanting/types";
import { EnchantmentSearch } from "@/features/planner/enchantment-search";
import { QuickPlanner } from "@/features/planner/quick-planner";
import type { QuickPlanStateV1 } from "@/lib/share-state";
import type { CatalogSnapshot } from "@/workers/protocol";

const catalog: CatalogSnapshot = {
  edition: "java",
  gameVersion: "26.2",
  items: [
    { id: "sword", name: "Sword" },
    { id: "bow", name: "Bow" },
  ],
  enchantments: [
    {
      id: "smite",
      name: "Smite",
      maxLevel: 5,
      supportedItemIds: ["sword"],
      incompatibleWith: ["sharpness"],
    },
    {
      id: "power",
      name: "Power",
      maxLevel: 5,
      supportedItemIds: ["bow"],
      incompatibleWith: [],
    },
    {
      id: "mending",
      name: "Mending",
      maxLevel: 1,
      supportedItemIds: ["sword", "bow"],
      incompatibleWith: [],
    },
    {
      id: "sharpness",
      name: "Sharpness",
      maxLevel: 5,
      supportedItemIds: ["sword"],
      incompatibleWith: ["smite"],
    },
  ],
};

function renderSearch({
  itemId = "sword",
  selected = [],
  allowAll = false,
  onSelect = vi.fn(),
}: {
  itemId?: string | null;
  selected?: EnchantmentLevel[];
  allowAll?: boolean;
  onSelect?: (enchantmentId: string) => void;
} = {}) {
  render(
    <EnchantmentSearch
      catalog={catalog}
      itemId={itemId}
      selected={selected}
      allowAll={allowAll}
      onSelect={onSelect}
    />,
  );
  return { onSelect };
}

afterEach(() => cleanup());

describe("searchable enchantment picker", () => {
  it("filters by case-insensitive display-name substring in alphabetic order", async () => {
    renderSearch();
    const input = screen.getByRole("combobox", { name: "Add enchantment" });
    await userEvent.click(input);
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "MendingMax level: I",
      "SharpnessMax level: V",
      "SmiteMax level: V",
    ]);

    await userEvent.type(input, "MiTe");
    expect(screen.getByRole("option", { name: /Smite.*Max level: V/i })).toHaveAttribute("aria-disabled", "false");
    expect(screen.queryByRole("option", { name: /Sharpness/i })).not.toBeInTheDocument();
  });

  it("excludes selected entries and disables incompatible results", async () => {
    renderSearch({ selected: [{ enchantmentId: "sharpness", level: 5 }] });
    await userEvent.click(screen.getByRole("combobox", { name: "Add enchantment" }));

    expect(screen.queryByRole("option", { name: /Sharpness/i })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Smite.*Incompatible/i })).toHaveAttribute("aria-disabled", "true");
  });

  it("filters to the target item unless allowAll exposes mixed-book options", async () => {
    const first = renderSearch();
    await userEvent.click(screen.getByRole("combobox", { name: "Add enchantment" }));
    expect(screen.queryByRole("option", { name: /Power/i })).not.toBeInTheDocument();
    cleanup();

    renderSearch({ allowAll: true });
    await userEvent.click(screen.getByRole("combobox", { name: "Add enchantment" }));
    expect(screen.getByRole("option", { name: /Power.*Max level: V/i })).toHaveAttribute("aria-disabled", "false");
    expect(first.onSelect).not.toHaveBeenCalled();
  });

  it("shows the no-target and no-match states", async () => {
    renderSearch({ itemId: null });
    expect(screen.getByRole("combobox", { name: "Add enchantment" })).toBeDisabled();
    expect(screen.getByText("Choose a target item first.")).toBeVisible();
    cleanup();

    renderSearch();
    const input = screen.getByRole("combobox", { name: "Add enchantment" });
    await userEvent.type(input, "not in catalog");
    expect(screen.getByText("No enchantments match your search.")).toBeVisible();
  });

  it("clears and closes on Escape", async () => {
    renderSearch();
    const input = screen.getByRole("combobox", { name: "Add enchantment" });
    await userEvent.type(input, "sharp");
    expect(screen.getByRole("option", { name: /Sharpness/i })).toBeVisible();

    await userEvent.keyboard("{Escape}");
    expect(input).toHaveValue("");
    expect(screen.queryByRole("option", { name: /Sharpness/i })).not.toBeInTheDocument();
  });

  it("reopens on a second click after Escape and accepts a unique search via Enter", async () => {
    const { onSelect } = renderSearch();
    const input = screen.getByRole("combobox", { name: "Add enchantment" });
    const user = userEvent.setup();
    await user.type(input, "sharp{Escape}");
    await user.click(input);
    expect(input).toHaveAttribute("aria-expanded", "true");
    await user.type(input, "sharp{Enter}");
    expect(onSelect).toHaveBeenCalledWith("sharpness");
  });

  it("implements active-descendant arrow navigation and Enter selection", async () => {
    const onSelect = vi.fn();
    renderSearch({ onSelect });
    const user = userEvent.setup();
    const input = screen.getByRole("combobox", { name: "Add enchantment" });
    await user.type(input, "sharp");
    expect(input).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox", { name: "Available enchantments" });
    const option = within(listbox).getByRole("option", { name: /Sharpness/i });
    expect(option).toHaveAttribute("aria-selected", "false");
    expect(option).toHaveAttribute("tabindex", "-1");

    await user.keyboard("{ArrowDown}");
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("aria-activedescendant", option.id);
    expect(option).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Enter}");

    expect(onSelect).toHaveBeenCalledWith("sharpness");
    expect(input).toHaveValue("");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("option", { name: /Sharpness/i })).not.toBeInTheDocument();
  });

  it("keeps the parent target-change cleanup behavior", async () => {
    function Harness() {
      const [state, setState] = useState<QuickPlanStateV1>({
        schemaVersion: 1,
        plannerMode: "quick",
        optimizeMode: "least-total-levels",
        targetItemId: "sword",
        enchantments: [{ enchantmentId: "sharpness", level: 5 }],
      });
      return (
        <QuickPlanner
          state={state}
          catalog={catalog}
          onChange={setState}
          onLoadExample={() => {}}
        />
      );
    }

    render(<Harness />);
    expect(screen.getByText("Sharpness")).toBeVisible();
    await userEvent.selectOptions(screen.getByLabelText("Target item"), "bow");
    expect(screen.queryByText("Sharpness")).not.toBeInTheDocument();
  });
});
