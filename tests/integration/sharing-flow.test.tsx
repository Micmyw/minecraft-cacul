// @vitest-environment-options {"url":"https://enchantmentcalculator.com/"}

import { webcrypto } from "node:crypto";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { solve } from "@/domain/enchanting/solver";
import type { SolveRequest } from "@/domain/enchanting/types";
import { CalculatorShell } from "@/features/planner/calculator-shell";
import { getExamplePlan } from "@/features/planner/example-plans";
import { decodeBuild, encodeBuild } from "@/features/sharing/build-link";
import { decodeRelay, encodeRelay } from "@/features/sharing/relay";
import { createDefaultPlannerDrafts, loadSavedPlan, savePlan } from "@/lib/local-storage";
import { guideLinkHref, rememberGuideClick } from "@/lib/product-analytics";
import { encodePlanState, planStateToSolveRequest } from "@/lib/share-state";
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
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Offline")));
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

describe("guide plans and saved drafts", () => {
  const preset = guideLinkHref("/?keep=safe#plan=" + encodePlanState(plan), "pickaxe_enchantments", "fortune_pickaxe");
  const { target, sacrifices } = planStateToSolveRequest(plan);
  const fromTable = { ...createDefaultPlannerDrafts().inventory, target, sacrifices };

  it("previews a guide without attributing an external build and lets the player restore their earlier draft", async () => {
    const user = userEvent.setup();
    rememberGuideClick("pickaxe_enchantments", "fortune_pickaxe");
    window.history.replaceState(null, "", preset);
    render(<CalculatorShell />);
    const preview = within(await screen.findByRole("dialog", { name: "Preview guide plan" }));
    expect(await preview.findByText("23 levels")).toBeVisible();
    expect(preview.queryByRole("button", { name: "Play challenge" })).not.toBeInTheDocument();
    expect(loadSavedPlan(catalog)?.quick.targetItemId).toBe("bow");
    expect(window.location.search).toBe("?keep=safe");
    expect(window.location.hash).toBe("");
    expect(names()).toEqual([]);

    await user.click(preview.getByRole("button", { name: "Use this plan" }));
    expect(loadSavedPlan(catalog)?.quick).toEqual(plan);
    expect(screen.queryByText("Your anvil work order")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Calculate Anvil Order" }));
    await screen.findByText("Your anvil work order");
    expect(names()).toEqual(["calculator_start", "calculation_success"]);
    for (const [, , params] of gtag.mock.calls) {
      expect(params).toMatchObject({ guide_source: "pickaxe_enchantments", preset_id: "fortune_pickaxe" });
      expect(params).not.toHaveProperty("share_source");
    }
    expect(screen.getByRole("link", { name: "See both pickaxe builds" })).toHaveAttribute("href", "/minecraft-pickaxe-enchantments");
    await user.click(screen.getByRole("button", { name: "Restore previous plan" }));
    expect(loadSavedPlan(catalog)?.quick.targetItemId).toBe("bow");
    expect(screen.getByRole("link", { name: "Infinity or Mending?" })).toHaveAttribute("href", "/minecraft-infinity-vs-mending");
    expect(screen.queryByText("Your anvil work order")).not.toBeInTheDocument();
  });

  it("keeps a saved draft through cancellation and reload even with no referrer", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", preset);
    render(<CalculatorShell />);
    await user.click(await screen.findByRole("button", { name: "Keep my draft" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(window.location.hash).toBe("");
    cleanup();
    render(<CalculatorShell />);
    expect(await screen.findByLabelText("Target item")).toHaveValue("bow");
    expect(names()).toEqual([]);
  });

  it("checks the inactive inventory before importing a table plan and restores both drafts on undo", async () => {
    const user = userEvent.setup();
    const before = loadSavedPlan(catalog)!;
    before.inventory.target.itemId = "boots";
    before.inventory.target.priorWork = 2;
    savePlan(before);
    rememberGuideClick("enchanting_table");
    window.history.replaceState(null, "", guideLinkHref("/#plan=" + encodePlanState(fromTable), "enchanting_table"));
    render(<CalculatorShell />);
    const use = await screen.findByRole("button", { name: "Use this plan" });
    expect(loadSavedPlan(catalog)).toEqual(before);
    await user.click(use);
    expect(loadSavedPlan(catalog)).toEqual({ ...before, plannerMode: "inventory", inventory: fromTable });
    expect(names()).toEqual(["calculator_start"]);
    expect(gtag.mock.calls[0][2]).toMatchObject({ guide_source: "enchanting_table", planner_mode: "inventory" });
    await user.click(screen.getByRole("button", { name: "Restore previous plan" }));
    expect(loadSavedPlan(catalog)).toEqual(before);
    expect(screen.getByLabelText("Target item")).toHaveValue("bow");
    await user.click(screen.getByRole("tab", { name: "Inventory Plan" }));
    expect(screen.getByLabelText("Target item")).toHaveValue("boots");
    expect(gtag.mock.calls.at(-1)?.[2]).not.toHaveProperty("guide_source");
  });

  it("opens the saved inventory directly with source attribution and leaves Quick Plan alone", async () => {
    const user = userEvent.setup();
    const before = { ...loadSavedPlan(catalog)!, inventory: fromTable };
    savePlan(before);
    rememberGuideClick("prior_work");
    window.history.replaceState(null, "", guideLinkHref("/#inventory", "prior_work"));
    render(<CalculatorShell />);
    expect(await screen.findByLabelText("Target item")).toHaveValue("pickaxe");
    expect(screen.getByRole("link", { name: "Check the count" })).toHaveAttribute("href", "/minecraft-prior-work-penalty");
    expect(loadSavedPlan(catalog)).toEqual({ ...before, plannerMode: "inventory" });
    expect(window.location.search).toBe("");
    expect(names()).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Calculate Anvil Order" }));
    await screen.findByText("Your anvil work order");
    expect(names()).toEqual(["calculator_start", "calculation_success"]);
    expect(gtag.mock.calls.at(-1)?.[2]).toMatchObject({ guide_source: "prior_work", planner_mode: "inventory" });
    await user.click(screen.getByRole("tab", { name: "Quick Plan" }));
    expect(window.location.hash).toBe("");
    expect(loadSavedPlan(catalog)).toEqual(before);
    expect(gtag.mock.calls.at(-1)?.[2]).not.toHaveProperty("guide_source");
  });

  it("compares later guide links with the open draft even after local persistence is cleared", async () => {
    const user = userEvent.setup();
    localStorage.clear();
    render(<CalculatorShell />);
    await user.click(await screen.findByRole("button", { name: "Bow" }));
    await user.click(screen.getByRole("button", { name: "Clear Saved Plan" }));
    window.history.replaceState(null, "", preset);
    fireEvent(window, new HashChangeEvent("hashchange"));
    await user.click(await screen.findByRole("button", { name: "Keep my draft" }));
    expect(screen.getByLabelText("Target item")).toHaveValue("bow");
    expect(loadSavedPlan(catalog)).toBeNull();
  });

  it("opens Quick Plan from the challenge page without losing the active inventory", async () => {
    const user = userEvent.setup();
    const saved = { ...loadSavedPlan(catalog)!, plannerMode: "inventory" as const, inventory: fromTable };
    savePlan(saved);
    rememberGuideClick("anvil_challenge");
    window.history.replaceState(null, "", guideLinkHref("/#quick", "anvil_challenge"));
    render(<CalculatorShell />);
    expect(await screen.findByLabelText("Target item")).toHaveValue("bow");
    expect(loadSavedPlan(catalog)).toEqual({ ...saved, plannerMode: "quick" });
    expect(names()).toEqual([]);
    await user.click(screen.getByRole("button", { name: /Power V/ }));
    expect(gtag.mock.calls[0][2]).toMatchObject({ guide_source: "anvil_challenge", planner_mode: "quick" });
    expect(window.location.hash).toBe("");
  });
});

describe("incoming share interactions", () => {
  it("sends the moves only on explicit posting and keeps scores out of analytics", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("crypto", webcrypto);
    const short = { ...plan, enchantments: plan.enchantments.slice(0, 2) };
    const relay = encodeRelay(short, [[0, 1], [0, 2]]);
    const empty = { top: [], count: 0 };
    const personal = { rank: 1, alias: "Moss Lynx", levels: decodeRelay(relay, catalog)!.score, mine: true };
    const fetchBoard = vi.fn()
      .mockResolvedValueOnce(Response.json(empty))
      .mockResolvedValueOnce(Response.json(empty))
      .mockResolvedValueOnce(Response.json({}, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ top: [personal], count: 1, personal }))
      .mockResolvedValueOnce(Response.json(empty));
    vi.stubGlobal("fetch", fetchBoard);
    const game = await receive(relay);
    for (const name of ["Efficiency V", "Fortune III"]) {
      await user.click(await game.findByRole("button", { name }));
      await user.click(game.getByRole("button", { name: /^Merge ·/ }));
    }
    const press = (name: string) => user.click(game.getByRole("button", { name }));
    await game.findByText("First place is open");
    await press("Refresh scores");
    await waitFor(() => expect(fetchBoard).toHaveBeenCalledTimes(2));
    const body = (index: number) => JSON.parse(fetchBoard.mock.calls[index][1].body);
    const key = body(0).key;
    expect(key).toMatch(/^[a-f0-9]{64}$/);
    expect(body(0)).toEqual({ action: "read", key });
    expect(body(1)).toEqual(body(0));
    expect(names().filter(name => name === "leaderboard_view")).toHaveLength(1);

    await press("Post my score");
    await game.findByText(/Too many attempts/);
    expect(names()).not.toContain("leaderboard_post");
    await press("Post my score");
    await game.findByText("Verified. Your best score is on the board.");
    expect(body(2)).toEqual({ action: "submit", key, relay });
    expect(body(3)).toEqual(body(2));
    await press("Remove my score");
    expect(fetchBoard).toHaveBeenCalledTimes(4);
    await press("Confirm removal");
    await game.findByText("Your score has been removed.");
    expect(body(4)).toEqual({ action: "remove", key });
    for (const [url, options] of fetchBoard.mock.calls) {
      expect(url).toBe("/api/challenge-board");
      expect(options.method).toBe("POST");
    }
    expect(gtag.mock.calls.filter(([, name]) => name.startsWith("leaderboard_"))).toEqual(
      ["leaderboard_view", "leaderboard_post"].map(name =>
        ["event", name, { ...locationParams, share_source: "challenge_link" }]),
    );
  });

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
    expect(names().filter(name => name !== "social_share_action").slice(-5)).toEqual([
      "challenge_retry", "challenge_start", "challenge_complete", "challenge_copy", "challenge_reshare",
    ]);
    expect(loadSavedPlan(catalog)?.quick.targetItemId).toBe("bow");
    expect(names().filter(name => name === "social_share_action")).toHaveLength(3);
    for (const [, event, params] of gtag.mock.calls) {
      expect(params).toEqual(event === "social_share_action"
        ? { ...locationParams, share_kind: "challenge", share_target: "clipboard", share_action: "copy" }
        : { ...locationParams, share_source: "challenge_link" });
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
      expect(names()).toEqual(["challenge_open", "challenge_start", "challenge_complete", "social_share_action", "challenge_native"]);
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

  it("forwards a preview without adopting the build and offers a tagged fallback when an editor is blocked", async () => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    const popup = vi.spyOn(window, "open").mockReturnValue(null);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const hash = encodeBuild(plan);
    const preview = await receive(hash);
    await user.click(await preview.findByRole("button", { name: "Share this build" }));
    const card = within(await screen.findByRole("dialog", { name: "Share your build" }));
    await user.type(await card.findByLabelText(/Build name/), "Sky&Stone");
    expect(popup).not.toHaveBeenCalled();
    expect(card.queryAllByRole("link")).toHaveLength(0);
    await user.click(card.getByRole("button", { name: "WhatsApp" }));
    expect(popup).toHaveBeenCalledExactlyOnceWith(expect.any(String), "_blank", "noopener,noreferrer");
    const url = new URL(String(popup.mock.calls[0][0]));
    expect(url.origin).toBe("https://wa.me");
    const message = url.searchParams.get("text")!;
    expect(message).toContain("Sky&Stone");
    expect(message.split("\n").at(-1)).toBe(window.location.origin + "/?via=whatsapp" + hash);
    expect(clipboard).not.toHaveBeenCalled();
    expect(names()).toEqual(["build_link_open", "card_open", "social_share_action"]);
    expect(gtag.mock.calls.at(-1)?.[2]).toEqual({
      ...locationParams, share_kind: "build", share_target: "whatsapp", share_action: "open",
    });
    await user.click(card.getByRole("button", { name: "Copy for WhatsApp" }));
    expect(clipboard).toHaveBeenCalledExactlyOnceWith(message);
    expect(names()).toContain("card_copy");
    await user.click(card.getByRole("button", { name: /Back to shared build/ }));
    await screen.findByText("23 levels");
    expect(window.location.hash).toBe(hash);
    expect(loadSavedPlan(catalog)?.quick.targetItemId).toBe("bow");
    expect(names()).not.toContain("build_remix");
    expect(JSON.stringify(gtag.mock.calls)).not.toMatch(/Sky|Stone|#build|private|pickaxe/);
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
    expect(gtag.mock.calls.at(-2)).toEqual(["event", "social_share_action", {
      ...locationParams, share_kind: "build", share_target: "clipboard", share_action: "copy",
    }]);
    expect(gtag.mock.calls.filter(([, event]) => event !== "social_share_action").slice(-2)).toEqual(["card_open", "card_copy"].map((event) => [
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
    expect(screen.getByRole("link", { name: /What to change/ })).toHaveAttribute("href", "/minecraft-anvil-too-expensive");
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
