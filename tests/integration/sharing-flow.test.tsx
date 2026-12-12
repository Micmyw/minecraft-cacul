// @vitest-environment-options {"url":"https://enchantmentcalculator.com/"}

import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { solve } from "@/domain/enchanting/solver";
import type { SolveRequest } from "@/domain/enchanting/types";
import { CalculatorShell } from "@/features/planner/calculator-shell";
import { getExamplePlan } from "@/features/planner/example-plans";
import { decodeBuild, encodeBuild } from "@/features/sharing/build-link";
import { decodeRelay, encodeRelay } from "@/features/sharing/relay";
import { createDefaultPlannerDrafts, loadSavedPlan, savePlan } from "@/lib/local-storage";
import { planStateToSolveRequest } from "@/lib/share-state";
import { createCatalogSnapshot } from "@/workers/protocol";

vi.mock("@/workers/worker-client", () => ({
  EnchantmentSolverClient: class {
    async getCatalog() { return createCatalogSnapshot(); }
    solve(request: SolveRequest) { return solve(request); }
    cancelActive() {}
    terminate() {}
  },
}));

const catalog = createCatalogSnapshot();
const plan = { ...getExamplePlan("fortune_pickaxe").state, gameVersion: catalog.gameVersion };
const invitation = encodeRelay(plan, [[0, 2], [3, 4], [0, 3], [0, 1]]);
const gtag = vi.fn();
const names = () => gtag.mock.calls.map((call) => call[1]);
const locationParams = { page_location: window.location.origin + "/" };

// jsdom lacks layout scrolling and may not implement the dialog lifecycle.
const dialog = HTMLDialogElement.prototype;
const needsDialog = !dialog.showModal;
const needsScroll = !Element.prototype.scrollIntoView;
beforeAll(() => {
  if (needsScroll) Element.prototype.scrollIntoView = vi.fn();
  if (!needsDialog) return;
  dialog.showModal = function () { this.open = true; };
  dialog.close = function () { this.open = false; };
});
afterAll(() => {
  if (needsScroll) Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  if (!needsDialog) return;
  Reflect.deleteProperty(dialog, "showModal");
  Reflect.deleteProperty(dialog, "close");
});

beforeEach(() => {
  vi.stubGlobal("gtag", gtag);
  const draft = createDefaultPlannerDrafts();
  draft.quick.targetItemId = "bow";
  savePlan(draft);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  gtag.mockClear();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

async function receive(hash: string) {
  window.history.replaceState(null, "", "/?secret=private" + hash);
  render(<CalculatorShell />);
  return within(await screen.findByRole("dialog"));
}

describe("incoming share interactions", () => {
  it("counts first moves and successful reshares once per round without reporting the plan", { timeout: 15_000 }, async () => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText")
      .mockRejectedValueOnce(new DOMException("Denied", "NotAllowedError"))
      .mockResolvedValue(undefined);
    const game = await receive(invitation);
    const press = (name: string | RegExp) => user.click(game.getByRole("button", { name }));
    const merge = async (book: string) => {
      await press(book);
      await press(/^Merge ·/);
    };

    expect(names()).toEqual(["challenge_link_open", "challenge_open"]);
    expect(await game.findByText("23 levels")).toBeVisible();
    await merge("Efficiency V");
    await press(/^Undo/i);
    for (const book of ["Efficiency V", "Fortune III", "Unbreaking III", "Mending I"]) await merge(book);
    expect(names()).toEqual(["challenge_link_open", "challenge_open", "challenge_start", "challenge_complete"]);
    await press("Copy challenge");
    expect(clipboard).toHaveBeenCalledTimes(1);
    expect(names()).not.toContain("challenge_copy");
    expect(names()).not.toContain("challenge_reshare");
    await press("Copy challenge");
    await press("Copy challenge");
    expect(names().filter((event) => event === "challenge_copy")).toHaveLength(2);
    expect(names().filter((event) => event === "challenge_reshare")).toHaveLength(1);
    const copied = clipboard.mock.calls[1][0];
    const hash = copied.match(/#relay=[^\s]+/u)?.[0] ?? "";
    expect(hash).toMatch(/^#relay=v1r-/);
    expect(decodeRelay(hash, catalog)).toEqual({ plan, score: 27 });
    expect(copied).not.toContain("secret=");

    await press("Try again");
    await merge("Fortune III");
    await press("Merge books");
    await press("Unbreaking III");
    await merge("Mending I");
    await merge("Mending I + Unbreaking III");
    await merge("Efficiency V");
    expect(game.getByText("A tie!")).toBeVisible();
    await press("Copy challenge");
    expect(names().slice(-5)).toEqual([
      "challenge_retry", "challenge_start", "challenge_complete", "challenge_copy", "challenge_reshare",
    ]);
    expect(loadSavedPlan(catalog)?.quick.targetItemId).toBe("bow");
    for (const [, , params] of gtag.mock.calls) {
      expect(params).toEqual({ ...locationParams, share_source: "challenge_link" });
    }
  });

  it("does not count a cancelled share or an original invitation as an incoming relay", async () => {
    const user = userEvent.setup();
    const draft = createDefaultPlannerDrafts();
    draft.quick = { ...plan, enchantments: plan.enchantments.slice(0, 2) };
    savePlan(draft);
    const share = vi.fn()
      .mockRejectedValueOnce(new DOMException("Cancelled", "AbortError"))
      .mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { configurable: true, value: share });
    try {
      render(<CalculatorShell />);
      await user.click(await screen.findByRole("button", { name: "Anvil challenge" }));
      const game = within(await screen.findByRole("dialog"));
      for (const name of ["Efficiency V", "Fortune III"]) {
        await user.click(await game.findByRole("button", { name }));
        await user.click(game.getByRole("button", { name: /^Merge ·/ }));
      }
      const send = game.getByRole("button", { name: "Share" });
      await user.click(send);
      expect(names()).toEqual(["challenge_open", "challenge_start", "challenge_complete"]);
      await user.click(send);
      expect(share).toHaveBeenCalledTimes(2);
      expect(names()).toEqual(["challenge_open", "challenge_start", "challenge_complete", "challenge_native"]);
      expect(gtag.mock.calls.at(-1)?.[2]).toEqual({ ...locationParams, share_source: "calculator" });
    } finally {
      Reflect.deleteProperty(navigator, "share");
    }
  });

  it("previews an incoming build without touching the draft until the player chooses to use it", async () => {
    const user = userEvent.setup();
    const preview = await receive(encodeBuild(plan));
    const use = await preview.findByRole("button", { name: "Use this build" });
    await waitFor(() => expect(use).toBeEnabled());
    expect(loadSavedPlan(catalog)?.quick.targetItemId).toBe("bow");
    expect(preview.getByText("23 levels")).toBeVisible();
    const params = { ...locationParams, share_source: "build_link" };
    expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "build_link_open", params);

    await user.click(use);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await screen.findByText("Your anvil work order")).toBeVisible();
    expect(window.location.hash).toBe("");
    expect(loadSavedPlan(catalog)?.quick).toEqual(plan);
    expect(names().filter((event) => event === "build_remix")).toHaveLength(1);
    expect(gtag).toHaveBeenCalledWith("event", "build_remix", params);
    expect(JSON.stringify(gtag.mock.calls)).not.toMatch(/#build|secret=|pickaxe|efficiency|mending|totalLevels|targetItemId/i);
    await user.click(screen.getByRole("button", { name: "Restore previous plan" }));
    expect(loadSavedPlan(catalog)?.quick.targetItemId).toBe("bow");
  });

  it("keeps a custom card name in the post and out of the build link and analytics", async () => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const preview = await receive(encodeBuild(plan));
    await preview.findByText("23 levels");
    await user.click(preview.getByRole("button", { name: "Use this build" }));
    await user.selectOptions(screen.getByLabelText("Efficiency level"), "4");
    await user.click(screen.getByRole("button", { name: "Calculate Anvil Order" }));
    await screen.findByText("Your anvil work order");
    await user.click(screen.getByRole("button", { name: "Share build card" }));
    const card = within(await screen.findByRole("dialog", { name: "Share your build" }));
    await user.type(await card.findByRole("textbox", { name: /Build name/ }), "SecretMine");
    await user.click(card.getByRole("button", { name: "Copy post" }));
    const post = clipboard.mock.calls[0][0];
    expect(post).toContain("SecretMine");
    const edited = { ...plan, enchantments: plan.enchantments.map(e => e.enchantmentId === "efficiency" ? { ...e, level: 4 } : e) };
    expect(post.split("\n").at(-1)).toBe(window.location.origin + "/" + encodeBuild(edited));
    expect(gtag.mock.calls.slice(-2)).toEqual(["card_open", "card_copy"].map((event) => [
      "event", event, { ...locationParams, share_source: "build_link" },
    ]));
  });

  it("counts help copies for blocked builds only when the clipboard accepts the request", async () => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText")
      .mockRejectedValueOnce(new DOMException("Denied", "NotAllowedError"))
      .mockResolvedValue(undefined);
    const { target, sacrifices } = planStateToSolveRequest(plan);
    const hash = encodeBuild({
      ...createDefaultPlannerDrafts().inventory, target: { ...target, priorWork: 6 }, sacrifices,
    });
    const preview = await receive(hash);
    await preview.findByText(/No Survival order works/);
    await user.click(preview.getByRole("button", { name: "Use this build" }));
    const ask = screen.getByRole("button", { name: /request for help/i });
    await user.click(ask);
    expect(names()).not.toContain("help_copy");
    await user.click(ask);
    expect(gtag.mock.calls.at(-1)).toEqual(["event", "help_copy", { ...locationParams, share_source: "build_link" }]);
    const url = new URL(clipboard.mock.calls[1][0].split("\n").at(-1)!);
    expect(url.origin).toBe(window.location.origin);
    expect(url.search).toBe("");
    expect(decodeBuild(url.hash, catalog)).toEqual(decodeBuild(hash, catalog));
  });

  it("identifies an opened reshare without tracking any player or invitation ID", async () => {
    await receive(encodeRelay(plan, [[0, 1], [0, 2], [0, 3], [0, 4]], true));
    expect(names()).toEqual(["challenge_link_open", "challenge_reshare_open", "challenge_open"]);
    expect(gtag.mock.calls[1][2]).toEqual({ ...locationParams, share_source: "challenge_link" });
  });

  it.each(["#relay=damaged", "#relay=v1r-bad", "#build=damaged"])("does not count %s as an incoming open", async (hash) => {
    await receive(hash);
    expect(gtag).not.toHaveBeenCalled();
    expect(loadSavedPlan(catalog)?.quick.targetItemId).toBe("bow");
  });
});
