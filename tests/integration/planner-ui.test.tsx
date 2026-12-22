// @vitest-environment-options {"url":"https://enchantmentcalculator.com/"}

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SolveResult } from "@/domain/enchanting/types";
import { CalculatorShell } from "@/features/planner/calculator-shell";
import { CalculateButton } from "@/features/planner/calculate-button";
import { EnchantmentPicker } from "@/features/planner/enchantment-picker";
import { PlannerTabs } from "@/features/planner/planner-tabs";
import { ResultSummary } from "@/features/planner/result-summary";
import { ResultSteps } from "@/features/planner/result-steps";
import { TargetEditor } from "@/features/planner/target-editor";
import { formatStepsForClipboard } from "@/features/planner/planner-format";
import type { CombineStep } from "@/domain/enchanting/types";
import {
  createDefaultPlannerDrafts,
  SAVED_PLAN_KEY,
} from "@/lib/local-storage";
import { loadoutPresets } from "@/content/loadout-presets";
import { rememberGuideClick, consumeGuideAttribution } from "@/lib/product-analytics";
import { decodePlanState, encodePlanState } from "@/lib/share-state";
import { createCatalogSnapshot } from "@/workers/protocol";
import type { CatalogSnapshot } from "@/workers/protocol";

const workerMocks = vi.hoisted(() => ({
  getCatalog: vi.fn(),
  solve: vi.fn(),
  cancelActive: vi.fn(),
  terminate: vi.fn(),
}));

vi.mock("@/workers/worker-client", () => ({
  EnchantmentSolverClient: class {
    getCatalog = workerMocks.getCatalog;
    solve = workerMocks.solve;
    cancelActive = workerMocks.cancelActive;
    terminate = workerMocks.terminate;
  },
}));

const catalog: CatalogSnapshot = {
  edition: "java",
  gameVersion: "26.2",
  items: [
    { id: "sword", name: "Sword" },
    { id: "bow", name: "Bow" },
  ],
  enchantments: [
    {
      id: "sharpness",
      name: "Sharpness",
      maxLevel: 5,
      supportedItemIds: ["sword"],
      incompatibleWith: ["smite"],
    },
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
  ],
};

const successResult: SolveResult = {
  status: "success",
  quality: "exact-optimal",
  steps: [],
  totalLevels: 12,
  highestStepCost: 7,
  finalPriorWork: 2,
  legalInSurvival: true,
  baselineTotalLevels: 15,
  levelsSaved: 3,
  warnings: [],
  statistics: { exploredStates: 10, elapsedMs: 1, exactSearch: true },
};

afterEach(() => {
  cleanup();
  consumeGuideAttribution("", "");
});

function saveCalculatorDrafts(plannerMode: "quick" | "inventory" = "quick") {
  const drafts = createDefaultPlannerDrafts();
  drafts.plannerMode = plannerMode;
  drafts.quick = {
    ...drafts.quick,
    targetItemId: "sword",
    enchantments: [{ enchantmentId: "sharpness", level: 5 }],
  };
  drafts.inventory = {
    ...drafts.inventory,
    target: { ...drafts.inventory.target, itemId: "sword" },
    sacrifices: [
      {
        id: "book-1",
        kind: "book",
        itemId: null,
        enchantments: [{ enchantmentId: "sharpness", level: 5 }],
        priorWork: 2,
      },
    ],
  };
  localStorage.setItem(SAVED_PLAN_KEY, JSON.stringify(drafts));
  return drafts;
}

function navigateToHash(hash: string) {
  window.history.replaceState(null, "", `/?keep=present#${hash}`);
  fireEvent(window, new HashChangeEvent("hashchange"));
}

function analyticsCalls() {
  return analyticsMock().mock.calls;
}

function analyticsMock() {
  return (window as unknown as { gtag: ReturnType<typeof vi.fn> }).gtag;
}

describe("planner UI", () => {
  it("switches between Quick and Inventory tabs with real buttons", async () => {
    const onChange = vi.fn();
    render(<PlannerTabs value="quick" onChange={onChange} />);
    await userEvent.click(screen.getByRole("tab", { name: "Inventory Plan" }));
    expect(onChange).toHaveBeenCalledWith("inventory");
  });

  it("connects tabs to their panels and supports arrow-key activation", async () => {
    function Harness() {
      const [mode, setMode] = useState<"quick" | "inventory">("quick");
      return <PlannerTabs value={mode} onChange={setMode} />;
    }

    const user = userEvent.setup();
    render(<Harness />);
    const quick = screen.getByRole("tab", { name: "Quick Plan" });
    const inventory = screen.getByRole("tab", { name: "Inventory Plan" });
    expect(quick).toHaveAttribute("aria-controls", "planner-panel-quick");
    expect(inventory).toHaveAttribute("aria-controls", "planner-panel-inventory");
    expect(quick).toHaveAttribute("tabindex", "0");
    expect(inventory).toHaveAttribute("tabindex", "-1");

    quick.focus();
    await user.keyboard("{ArrowRight}");
    expect(inventory).toHaveAttribute("aria-selected", "true");
    expect(inventory).toHaveFocus();
  });

  it("announces indeterminate calculation progress without inventing a percentage", () => {
    render(
      <CalculateButton
        disabled={false}
        calculating
        progress={0.42}
        onCalculate={() => {}}
        onCancel={() => {}}
      />,
    );
    const progressbar = screen.getByRole("progressbar", {
      name: "Searching valid anvil orders",
    });
    expect(progressbar).not.toHaveAttribute("aria-valuenow");
    expect(screen.getByText("Checking compatibility, level cost, and prior-work penalties.")).toBeVisible();
  });

  it("previews the next prior-work penalty beside inventory inputs", () => {
    render(
      <TargetEditor
        target={{
          id: "target",
          kind: "target",
          itemId: "sword",
          enchantments: [],
          priorWork: 3,
        }}
        catalog={catalog}
        onChange={() => {}}
      />,
    );
    expect(screen.getByText("Adds 7 penalty levels to the next anvil operation.")).toBeVisible();
  });

  it("adds the maximum applicable enchantment level", async () => {
    const onChange = vi.fn();
    render(
      <EnchantmentPicker
        catalog={catalog}
        itemId="sword"
        selected={[]}
        onChange={onChange}
        label="Wanted enchantments"
      />,
    );
    await userEvent.type(screen.getByLabelText("Add enchantment"), "sharp");
    expect(screen.queryByRole("option", { name: /Power/i })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: /Sharpness/i }));
    expect(onChange).toHaveBeenCalledWith([
      { enchantmentId: "sharpness", level: 5 },
    ]);
  });

  it("explains a negative Levels Saved value in preserve mode", () => {
    render(
      <ResultSummary
        result={{
          status: "success",
          quality: "exact-optimal",
          steps: [],
          totalLevels: 40,
          highestStepCost: 20,
          finalPriorWork: 1,
          legalInSurvival: true,
          baselineTotalLevels: 35,
          levelsSaved: -5,
          warnings: [],
          statistics: { exploredStates: 10, elapsedMs: 1, exactSearch: true },
        }}
        optimizeMode="preserve-future-work"
        onCopyLink={() => {}}
        onCopySteps={() => {}}
        onStartOver={() => {}}
      />,
    );
    expect(screen.getByText("Uses 5 more levels to preserve future work.")).toBeInTheDocument();
  });

  it("shows prior work and provides a resettable execution checklist", async () => {
    const step: CombineStep = {
      id: "step-1",
      left: {
        id: "target",
        kind: "target",
        itemId: "sword",
        enchantments: [],
        priorWork: 1,
      },
      right: {
        id: "book",
        kind: "book",
        itemId: null,
        enchantments: [{ enchantmentId: "sharpness", level: 5 }],
        priorWork: 2,
      },
      result: {
        id: "(target+book)",
        kind: "target",
        itemId: "sword",
        enchantments: [{ enchantmentId: "sharpness", level: 5 }],
        priorWork: 3,
      },
      levelCost: 8,
      legalInSurvival: true,
    };

    const { rerender } = render(<ResultSteps steps={[step]} catalog={catalog} />);
    expect(screen.getByText("Left prior work: 1")).toBeInTheDocument();
    expect(screen.getByText("Right prior work: 2")).toBeInTheDocument();
    expect(screen.getByText("New prior work: 3")).toBeInTheDocument();

    expect(formatStepsForClipboard([step], catalog)).toContain(
      "Left prior work: 1\nRight slot: Book — Sharpness V\nRight prior work: 2",
    );
    expect(formatStepsForClipboard([step], catalog)).toContain(
      "New prior work: 3",
    );

    expect(screen.getByRole("status")).toHaveTextContent("0 of 1 steps complete");
    await userEvent.click(screen.getByRole("checkbox", { name: "Mark step 1 complete" }));
    expect(screen.getByRole("status")).toHaveTextContent("1 of 1 steps complete");
    expect(screen.getByText("All done!")).toBeVisible();
    expect(screen.getByRole("article")).toHaveClass("is-complete");

    rerender(
      <ResultSteps
        steps={[{ ...step, levelCost: step.levelCost + 1 }]}
        catalog={catalog}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("0 of 1 steps complete");
    expect(screen.getByRole("checkbox", { name: "Mark step 1 complete" })).not.toBeChecked();

    await userEvent.click(screen.getByRole("checkbox", { name: "Mark step 1 complete" }));
    await userEvent.click(screen.getByRole("button", { name: "Reset step checklist" }));
    expect(screen.getByRole("status")).toHaveTextContent("0 of 1 steps complete");
  });

  it("separates exhaustive failure proof from a bounded-search diagnostic", () => {
    const common = {
      status: "no-legal-plan" as const,
      blockingSteps: [],
      warnings: ["Every final step costs at least 40 levels."],
      statistics: { exploredStates: 20, elapsedMs: 2, exactSearch: true },
    };

    const { rerender } = render(
      <ResultSummary
        result={{ ...common, quality: "exact-optimal" }}
        optimizeMode="least-total-levels"
        onCopyLink={() => {}}
        onCopySteps={() => {}}
        onStartOver={() => {}}
      />,
    );
    expect(screen.getByRole("heading", { name: "No Survival-legal plan exists" })).toBeVisible();
    expect(screen.getByText("Exhaustive Search")).toBeVisible();

    rerender(
      <ResultSummary
        result={{
          ...common,
          quality: "best-found",
          statistics: { ...common.statistics, exactSearch: false },
        }}
        optimizeMode="least-total-levels"
        onCopyLink={() => {}}
        onCopySteps={() => {}}
        onStartOver={() => {}}
      />,
    );
    expect(screen.getByRole("heading", { name: "No Survival-legal plan found" })).toBeVisible();
    expect(screen.getByText("Bounded Search")).toBeVisible();
    expect(screen.getByText(/not proof that no legal order exists/i)).toBeVisible();
  });

  it("does not repeat the sequential Too Expensive warning", () => {
    render(
      <ResultSummary
        result={{
          ...successResult,
          baselineTotalLevels: null,
          levelsSaved: null,
          warnings: ["The sequential order reaches Too Expensive."],
        }}
        optimizeMode="least-total-levels"
        onCopyLink={() => {}}
        onCopySteps={() => {}}
        onStartOver={() => {}}
      />,
    );
    expect(screen.getAllByText("The sequential order reaches Too Expensive.")).toHaveLength(1);
  });
});

describe("calculator product analytics", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
    localStorage.clear();
    (window as Window & { gtag?: ReturnType<typeof vi.fn> }).gtag = vi.fn();
    workerMocks.getCatalog.mockResolvedValue(catalog);
    workerMocks.solve.mockResolvedValue(successResult);
    workerMocks.cancelActive.mockClear();
    workerMocks.terminate.mockClear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("emits exactly one success result event for one Calculate action", async () => {
    saveCalculatorDrafts("quick");
    render(<CalculatorShell />);

    await userEvent.click(await screen.findByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");

    expect(analyticsCalls()).toEqual([
      ["event", "calculation_success", {
        planner_mode: "quick",
        optimization_mode: "least_total_levels",
        result_quality: "exact_optimal",
        result_status: "success",
        book_count_bucket: "1-3",
        page_location: "https://enchantmentcalculator.com/",
      }],
    ]);
  });

  it("starts each planner mode once only after a meaningful user draft action", async () => {
    render(<CalculatorShell />);
    const quickTarget = await screen.findByLabelText("Target item");
    expect(analyticsCalls()).toHaveLength(0);

    await userEvent.selectOptions(quickTarget, "sword");
    await userEvent.selectOptions(quickTarget, "bow");
    expect(analyticsCalls().filter((call) => call[1] === "calculator_start")).toEqual([
      ["event", "calculator_start", expect.objectContaining({
        planner_mode: "quick",
        result_status: "not_calculated",
      })],
    ]);

    await userEvent.click(screen.getByRole("tab", { name: "Inventory Plan" }));
    const inventoryTarget = screen.getByLabelText("Target item");
    await userEvent.selectOptions(inventoryTarget, "sword");
    expect(analyticsCalls().filter((call) => call[1] === "calculator_start")).toEqual([
      ["event", "calculator_start", expect.objectContaining({ planner_mode: "quick" })],
      ["event", "calculator_start", expect.objectContaining({ planner_mode: "inventory" })],
    ]);
  });

  it("loads an example into Quick only and emits its controlled analytics events", async () => {
    saveCalculatorDrafts("quick");
    render(<CalculatorShell />);
    const urlBeforeLoad = window.location.href;
    await userEvent.click(await screen.findByRole("button", { name: "Maxed Sword" }));

    expect(screen.getByLabelText("Target item")).toHaveValue("sword");
    expect(window.location.href).toBe(urlBeforeLoad);
    expect(analyticsCalls()).toContainEqual([
      "event",
      "example_loaded",
      expect.objectContaining({
        planner_mode: "quick",
        example_type: "maxed_sword",
      }),
    ]);
    expect(analyticsCalls().filter((call) => call[1] === "calculator_start")).toHaveLength(1);

    await userEvent.click(screen.getByRole("tab", { name: "Inventory Plan" }));
    expect(document.querySelector<HTMLInputElement>("#book-1-prior-work")).toHaveValue(2);
  });

  it("explains conflicts and can undo a change that drops books", async () => {
    render(<CalculatorShell />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Sword" }));
    await user.click(screen.getByRole("button", { name: /Sharpness V/ }));
    await user.selectOptions(screen.getByLabelText("Sharpness level"), "3");
    expect(screen.getByRole("button", { name: /Smite.*Conflicts with Sharpness/ })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Bow" }));
    expect(screen.queryByLabelText("Sharpness level")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByLabelText("Sharpness level")).toHaveValue("3");
    await user.click(screen.getByRole("button", { name: "Maxed Sword" }));
    await user.click(screen.getByRole("button", { name: "Restore previous plan" }));
    expect(screen.getByLabelText("Sharpness level")).toHaveValue("3");
  });

  it("copies the selected books and version to Inventory and keeps duplicate edits independent", async () => {
    workerMocks.getCatalog.mockResolvedValueOnce(createCatalogSnapshot());
    const user = userEvent.setup();
    render(<CalculatorShell />);
    await user.click(await screen.findByRole("button", { name: "Fortune Pickaxe" }));
    await user.selectOptions(screen.getByLabelText("Java ruleset"), "26.2");
    await user.selectOptions(screen.getByLabelText("Efficiency level"), "4");
    await user.click(screen.getByRole("button", { name: "Edit as Inventory Plan" }));
    expect(screen.getByLabelText("Java ruleset")).toHaveValue("26.2");
    expect(screen.getByLabelText("Target item")).toHaveValue("pickaxe");
    await user.click(screen.getByRole("button", { name: "Duplicate Book 1" }));
    expect(screen.getByRole("spinbutton", { name: /Book 5 Prior-work count/ })).toHaveFocus();
    const copy = screen.getByRole("group", { name: "Book 5 enchantments" });
    const level = copy.querySelector("select")!;
    expect(level).toHaveValue("4");
    await user.selectOptions(level, "2");
    const saved = JSON.parse(localStorage.getItem(SAVED_PLAN_KEY)!);
    expect(saved.inventory.sacrifices[0].enchantments[0].level).toBe(4);
    expect(saved.inventory.sacrifices[4].enchantments[0].level).toBe(2);
    expect(saved.quick.enchantments[0].level).toBe(4);
    await user.click(screen.getByRole("tab", { name: "Quick Plan" }));
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    try {
      await user.click(screen.getByRole("button", { name: "Edit as Inventory Plan" }));
      expect(confirm).toHaveBeenCalledOnce();
      expect(screen.getByRole("tab", { name: "Quick Plan" })).toHaveAttribute("aria-selected", "true");
      expect(JSON.parse(localStorage.getItem(SAVED_PLAN_KEY)!).inventory.sacrifices).toHaveLength(5);
    } finally {
      confirm.mockRestore();
    }
  });

  it("maps invalid input to invalid_input and never calculation_success", async () => {
    saveCalculatorDrafts("quick");
    workerMocks.solve.mockResolvedValueOnce({
      status: "invalid-input",
      errors: ["Invalid plan"],
    } satisfies SolveResult);
    render(<CalculatorShell />);

    await userEvent.click(await screen.findByRole("button", { name: /Calculate/i }));
    await screen.findByText("Invalid plan");

    expect(analyticsCalls()).toContainEqual([
      "event",
      "invalid_input",
      {
        planner_mode: "quick",
        optimization_mode: "least_total_levels",
        result_quality: "not_applicable",
        result_status: "invalid_input",
        book_count_bucket: "1-3",
        page_location: "https://enchantmentcalculator.com/",
      },
    ]);
    expect(analyticsCalls().some((call) => call[1] === "calculation_success")).toBe(false);
  });

  it("maps a blocked solve to no_legal_plan with Best Found quality", async () => {
    saveCalculatorDrafts("quick");
    workerMocks.solve.mockResolvedValueOnce({
      status: "no-legal-plan",
      quality: "best-found",
      blockingSteps: [],
      warnings: ["Every final step costs at least 40 levels."],
      statistics: { exploredStates: 20, elapsedMs: 2, exactSearch: false },
    } satisfies SolveResult);
    render(<CalculatorShell />);

    await userEvent.click(await screen.findByRole("button", { name: /Calculate/i }));
    await screen.findByText("No Survival-legal plan found");

    expect(analyticsCalls()).toContainEqual([
      "event",
      "no_legal_plan",
      expect.objectContaining({
        result_quality: "best_found",
        result_status: "no_legal_plan",
      }),
    ]);
  });

  it("emits copy_steps only after clipboard success", async () => {
    saveCalculatorDrafts("quick");
    const writeText = vi
      .fn()
      .mockRejectedValueOnce(new DOMException("Denied", "NotAllowedError"))
      .mockResolvedValueOnce(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<CalculatorShell />);
    await userEvent.click(await screen.findByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");
    analyticsMock().mockClear();

    await userEvent.click(screen.getByRole("button", { name: "Copy Steps" }));
    await screen.findByText(/Could not copy the steps/i);
    expect(analyticsCalls()).toHaveLength(0);

    await userEvent.click(screen.getByRole("button", { name: "Copy Steps" }));
    await screen.findByText("Steps copied.");
    expect(analyticsCalls()).toContainEqual([
      "event",
      "copy_steps",
      expect.objectContaining({ planner_mode: "quick", result_status: "success" }),
    ]);
  });

  it("emits share_link only after the share URL reaches the clipboard", async () => {
    saveCalculatorDrafts("quick");
    const writeText = vi
      .fn()
      .mockRejectedValueOnce(new DOMException("Denied", "NotAllowedError"))
      .mockResolvedValueOnce(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<CalculatorShell />);
    await userEvent.click(await screen.findByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");
    analyticsMock().mockClear();

    await userEvent.click(screen.getByRole("button", { name: "Copy Share Link" }));
    await screen.findByText(/Could not copy the share link/i);
    expect(analyticsCalls()).toHaveLength(0);
    expect(window.location.hash).toBe("");

    await userEvent.click(screen.getByRole("button", { name: "Copy Share Link" }));
    await screen.findByText("Share link copied.");
    expect(analyticsCalls()).toContainEqual([
      "event",
      "share_link",
      expect.objectContaining({ planner_mode: "quick", result_status: "success" }),
    ]);
  });

  it("uses the active planner mode for mode-change and result events", async () => {
    saveCalculatorDrafts("quick");
    render(<CalculatorShell />);
    await screen.findByRole("button", { name: /Calculate/i });

    await userEvent.click(screen.getByRole("tab", { name: "Inventory Plan" }));
    await waitFor(() => expect(analyticsCalls()).toContainEqual([
      "event",
      "planner_mode_change",
      expect.objectContaining({
        planner_mode: "inventory",
        result_status: "not_calculated",
      }),
    ]));

    analyticsMock().mockClear();
    await userEvent.click(screen.getByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");
    expect(analyticsCalls()).toContainEqual([
      "event",
      "calculation_success",
      expect.objectContaining({ planner_mode: "inventory" }),
    ]);
  });

  it("attributes a genuine preset visit only after a user calculate action and keeps it out of saved drafts and shared links", async () => {
    const fullCatalog = createCatalogSnapshot();
    workerMocks.getCatalog.mockResolvedValue(fullCatalog);
    const preset = loadoutPresets.find(({ id }) => id === "silk_touch_pickaxe")!;
    const encoded = encodePlanState(preset.state);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    rememberGuideClick("packed_ice", preset.id);
    window.history.replaceState(null, "", `/?keep=present&guide_source=packed_ice&preset_id=${preset.id}#plan=${encoded}`);
    render(<CalculatorShell />);

    const calculate = await screen.findByRole("button", { name: /Calculate/i });
    expect(analyticsCalls()).toHaveLength(0);
    expect(screen.getByLabelText("Java ruleset")).toHaveValue("26.4.1");
    expect(window.location.search).toBe("?keep=present");
    expect(window.location.hash).toBe(`#plan=${encoded}`);
    expect(localStorage.getItem(SAVED_PLAN_KEY)).not.toContain("guide_source");

    await userEvent.click(calculate);
    await screen.findByText("Exact Optimal");
    expect(analyticsCalls()).toEqual([
      ["event", "calculator_start", expect.objectContaining({ guide_source: "packed_ice", preset_id: preset.id })],
      ["event", "calculation_success", expect.objectContaining({ guide_source: "packed_ice", preset_id: preset.id })],
    ]);
    const serializedEvents = JSON.stringify(analyticsCalls());
    expect(serializedEvents).not.toMatch(/#plan|keep=|efficiency|silk_touch"|enchantmentId|targetItemId/);
    await userEvent.click(screen.getByRole("button", { name: "Copy Share Link" }));
    await screen.findByText("Share link copied.");
    const copied = new URL(writeText.mock.calls[0][0] as string);
    expect(copied.search).toBe("?keep=present");
    expect(decodePlanState(copied.hash.slice(6), fullCatalog)).toMatchObject({
      ok: true, state: { ...preset.state, gameVersion: "26.4.1" },
    });
    expect(copied.searchParams.has("guide_source")).toBe(false);
    expect(copied.searchParams.has("preset_id")).toBe(false);
    expect(analyticsCalls().at(-1)).toEqual(["event", "share_link", expect.objectContaining({ guide_source: "packed_ice", preset_id: preset.id })]);
  });

  it("ignores forged or mismatched preset provenance and never labels restoration as a start", async () => {
    saveCalculatorDrafts();
    window.history.replaceState(null, "", "/?guide_source=private_input&preset_id=private_book");
    render(<CalculatorShell />);
    await userEvent.click(await screen.findByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");
    expect(analyticsCalls()).toEqual([["event", "calculation_success", expect.not.objectContaining({ guide_source: expect.anything() })]]);
    expect(window.location.search).toBe("");
    cleanup();
    analyticsMock().mockClear();
    const drafts = createDefaultPlannerDrafts();
    drafts.quick.targetItemId = "sword";
    drafts.quick.enchantments = [{ enchantmentId: "sharpness", level: 5 }];
    rememberGuideClick("packed_ice", "silk_touch_pickaxe");
    window.history.replaceState(null, "", `/?guide_source=packed_ice&preset_id=silk_touch_pickaxe#plan=${encodePlanState(drafts.quick)}`);
    render(<CalculatorShell />);
    await userEvent.click(await screen.findByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");
    expect(analyticsCalls()).toEqual([["event", "calculation_success", expect.not.objectContaining({ preset_id: expect.anything() })]]);
  });

  it("keeps guide attribution on its own draft and clears it when a homepage example replaces that draft", async () => {
    saveCalculatorDrafts();
    rememberGuideClick("prior_work");
    window.history.replaceState(null, "", "/?guide_source=prior_work#calculator");
    render(<CalculatorShell />);
    await screen.findByRole("button", { name: /Calculate/i });
    await userEvent.click(screen.getByRole("tab", { name: "Inventory Plan" }));
    await userEvent.click(screen.getByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");
    expect(analyticsCalls().find((call) => call[1] === "calculation_success")?.[2]).not.toHaveProperty("guide_source");
    await userEvent.click(screen.getByRole("tab", { name: "Quick Plan" }));
    await userEvent.click(screen.getByRole("button", { name: "Maxed Sword" }));
    analyticsMock().mockClear();
    await userEvent.click(screen.getByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");
    expect(analyticsCalls()).toEqual([["event", "calculation_success", expect.not.objectContaining({ guide_source: expect.anything() })]]);
  });

  it("restores the legacy ruleset and lets users switch rules while keeping inputs and discarding stale share/results", async () => {
    const drafts = createDefaultPlannerDrafts();
    drafts.quick = { ...drafts.quick, gameVersion: "26.2", targetItemId: "sword", enchantments: [{ enchantmentId: "sharpness", level: 5 }] };
    window.history.replaceState(null, "", `/?keep=present#plan=${encodePlanState(drafts.quick)}`);
    render(<CalculatorShell />);
    await userEvent.click(await screen.findByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");
    expect(screen.getByLabelText("Java ruleset")).toHaveValue("26.2");
    expect(workerMocks.solve).toHaveBeenLastCalledWith(expect.objectContaining({ gameVersion: "26.2" }), expect.any(Function));
    await userEvent.selectOptions(screen.getByLabelText("Java ruleset"), "26.3");
    expect(screen.getByLabelText("Target item")).toHaveValue("sword");
    expect(screen.queryByText("Your anvil work order")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Books in input order")).toHaveTextContent("Sharpness V");
    expect(screen.getByLabelText("Java ruleset")).toHaveValue("26.3");
    expect(window.location.hash).toBe("");
    expect(window.location.search).toBe("?keep=present");
    await userEvent.click(screen.getByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");
    expect(workerMocks.solve).toHaveBeenLastCalledWith(expect.objectContaining({ gameVersion: "26.3" }), expect.any(Function));
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    await userEvent.click(screen.getByRole("button", { name: "Copy Share Link" }));
    await screen.findByText("Share link copied.");
    const copied = new URL(writeText.mock.calls[0][0] as string);
    expect(decodePlanState(copied.hash.slice(6), catalog)).toMatchObject({ ok: true, state: { gameVersion: "26.3" } });
  });

  it("clears earlier guide attribution when a different shared plan is restored by hash navigation", async () => {
    saveCalculatorDrafts();
    rememberGuideClick("prior_work");
    window.history.replaceState(null, "", "/?guide_source=prior_work#calculator");
    render(<CalculatorShell />);
    await screen.findByRole("button", { name: /Calculate/i });
    const drafts = createDefaultPlannerDrafts();
    drafts.quick.targetItemId = "sword";
    drafts.quick.enchantments = [{ enchantmentId: "sharpness", level: 5 }];
    window.history.replaceState(null, "", `/#plan=${encodePlanState(drafts.quick)}`);
    fireEvent(window, new HashChangeEvent("hashchange"));
    await userEvent.click(screen.getByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");
    expect(analyticsCalls()).toEqual([["event", "calculation_success", expect.not.objectContaining({ guide_source: expect.anything() })]]);
  });

  it("keeps both saved drafts when a damaged share link is opened", async () => {
    const saved = saveCalculatorDrafts("inventory");
    window.history.replaceState(null, "", "/#plan=v1.damaged");
    render(<CalculatorShell />);

    expect(await screen.findByRole("alert")).toHaveTextContent("damaged or incomplete");
    expect(screen.getByRole("tab", { name: "Inventory Plan" })).toHaveAttribute("aria-selected", "true");
    expect(document.querySelector("#book-1-prior-work")).toHaveValue(2);
    expect(JSON.parse(localStorage.getItem(SAVED_PLAN_KEY)!)).toEqual(saved);
  });

  it("detaches stale share links on edits, mode changes and example loads, retaining other URL parameters", async () => {
    const { quick } = saveCalculatorDrafts();
    const hash = `plan=${encodePlanState(quick)}`;
    window.history.replaceState(null, "", `/?keep=present#${hash}`);
    render(<CalculatorShell />);
    await userEvent.selectOptions(await screen.findByLabelText("Target item"), "bow");
    expect(window.location.hash).toBe("");
    cleanup();
    render(<CalculatorShell />);
    expect(await screen.findByLabelText("Target item")).toHaveValue("bow");

    navigateToHash(hash);
    await userEvent.click(screen.getByRole("tab", { name: "Inventory Plan" }));
    expect(window.location.hash).toBe("");
    navigateToHash(hash);
    await userEvent.click(screen.getByRole("button", { name: "Maxed Sword" }));
    expect(window.location.hash).toBe("");
    expect(window.location.search).toBe("?keep=present");
  });

  it("preserves results during ordinary anchor navigation and rejects late solves after a shared plan replaces them", async () => {
    const { inventory } = saveCalculatorDrafts();
    render(<CalculatorShell />);
    await userEvent.click(await screen.findByRole("button", { name: /Calculate/i }));
    await screen.findByText("Exact Optimal");
    navigateToHash("guides");
    navigateToHash("calculator");
    expect(screen.getByText("Exact Optimal")).toBeVisible();

    const lateSolve = Promise.withResolvers<SolveResult>();
    workerMocks.solve.mockReturnValueOnce(lateSolve.promise);
    await userEvent.click(screen.getByRole("button", { name: /Calculate/i }));
    workerMocks.cancelActive.mockClear();
    analyticsMock().mockClear();
    navigateToHash(`plan=${encodePlanState(inventory)}`);
    expect(workerMocks.cancelActive).toHaveBeenCalledOnce();
    expect(screen.getByRole("tab", { name: "Inventory Plan" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: "Cancel calculation" })).not.toBeInTheDocument();
    await act(async () => lateSolve.resolve(successResult));
    expect(screen.queryByText("Exact Optimal")).not.toBeInTheDocument();
    expect(analyticsCalls()).toHaveLength(0);
  });

  it("lets users retry catalog startup without saving an empty draft", async () => {
    const saved = saveCalculatorDrafts();
    workerMocks.getCatalog.mockRejectedValueOnce(new Error("Catalog unavailable"));
    render(<CalculatorShell />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not load/i);
    expect(workerMocks.terminate).toHaveBeenCalledOnce();
    expect(JSON.parse(localStorage.getItem(SAVED_PLAN_KEY)!)).toEqual(saved);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByLabelText("Target item")).toHaveValue("sword");
  });

  it("stops an unresponsive catalog worker and ignores a late startup", async () => {
    vi.useFakeTimers();
    try {
      const startup = Promise.withResolvers<CatalogSnapshot>();
      workerMocks.getCatalog.mockReturnValueOnce(startup.promise);
      render(<CalculatorShell />);
      await act(() => vi.advanceTimersByTimeAsync(15_000));
      expect(workerMocks.terminate).toHaveBeenCalledOnce();
      await act(async () => startup.resolve(catalog));
      expect(screen.getByRole("alert")).toHaveTextContent(/could not load/i);
      expect(localStorage.getItem(SAVED_PLAN_KEY)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
