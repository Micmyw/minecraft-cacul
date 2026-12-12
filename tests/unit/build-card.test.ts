import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { solve } from "@/domain/enchanting/solver";
import type { PlanStateV1 } from "@/domain/enchanting/types";
import { getExamplePlan } from "@/features/planner/example-plans";
import { BuildCard } from "@/features/sharing/build-card";
import { buildCardContent } from "@/features/sharing/card-renderer";
import { encodeBuild } from "@/features/sharing/build-link";
import { planStateToSolveRequest } from "@/lib/share-state";
import { createCatalogSnapshot } from "@/workers/protocol";
import { ingredient } from "../fixtures/ingredients";

const catalog = createCatalogSnapshot();
const pickaxe = getExamplePlan("fortune_pickaxe").state;

async function success(state: PlanStateV1) {
  const result = await solve(planStateToSolveRequest(state));
  if (result.status !== "success") throw new Error(result.status);
  return result;
}

describe("build card content", () => {
  it("uses the plan version, custom display name and comparable savings", async () => {
    const state = { ...pickaxe, gameVersion: "26.2" as const };
    const card = buildCardContent(state, await success(state), catalog, "  Lucky    Strike  ");
    expect(card).toMatchObject({
      title: "Lucky Strike", itemName: "Pickaxe", version: "26.2", total: 23, peak: 8, saved: 4,
      enchantments: ["Efficiency V", "Fortune III", "Mending", "Unbreaking III"],
    });
    expect(card.text).toContain("Lucky Strike (Pickaxe) · Java 26.2");
    expect(card.text).toContain("4 levels saved vs. sequential order");
  });

  it("includes only the actual resulting gear and suppresses misleading savings", async () => {
    const sharpness = (level: number) => ({ enchantmentId: "sharpness", level });
    const state: PlanStateV1 = {
      plannerMode: "inventory", schemaVersion: 1, optimizeMode: "least-total-levels",
      target: ingredient({ id: "t", kind: "target", enchantments: [sharpness(1)] }),
      sacrifices: [
        ingredient({ id: "a", kind: "book", enchantments: [sharpness(1), { enchantmentId: "fortune", level: 3 }] }),
        ingredient({ id: "b", kind: "book", enchantments: [sharpness(2)] }),
      ],
    };
    const card = buildCardContent(state, await success(state), catalog, "  ");
    expect(card).toMatchObject({ title: "Sword", enchantments: ["Sharpness II"], saved: 0 });
    expect(card.text).not.toMatch(/fortune|saved|sharpness iii/iu);
  });
});

describe("build card actions", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function mount(url = "https://localhost/" + encodeBuild(pickaxe)) {
    const onAction = vi.fn();
    const share = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { share, clipboard: { writeText } });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    render(createElement(BuildCard, { state: pickaxe, result: await success(pickaxe), catalog, url, onAction }));
    fireEvent.change(screen.getByLabelText(/Build name/), { target: { value: "Lucky Strike" } });
    return { onAction, share, writeText, url };
  }

  it("copies and hands off a post without adding the custom name to its link or events", async () => {
    const { onAction, share, writeText, url } = await mount();
    fireEvent.click(screen.getByRole("button", { name: "Copy post" }));
    await waitFor(() => expect(onAction).toHaveBeenCalledWith("card_copy"));
    const post = writeText.mock.calls[0][0] as string;
    expect(post).toContain("Lucky Strike");
    expect(post.split("\n").at(-1)).toBe(url);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(onAction).toHaveBeenCalledWith("card_native"));
    expect(share).toHaveBeenCalledWith({ title: "Lucky Strike", text: expect.stringContaining("Lucky Strike"), url });
    expect(onAction.mock.calls).toEqual([["card_copy"], ["card_native"]]);
  });

  it("does not count cancellation or a denied clipboard and offers manual copying", async () => {
    const { onAction, share, writeText, url } = await mount();
    share.mockRejectedValueOnce(new DOMException("Cancelled", "AbortError"));
    writeText.mockRejectedValueOnce(new Error("Denied"));
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Copy post" })).toBeEnabled());
    expect(screen.queryByLabelText("Post and build link")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copy post" }));
    expect((await screen.findByLabelText<HTMLTextAreaElement>("Post and build link")).value).toContain(url);
    expect(onAction).not.toHaveBeenCalled();
  });

  it("keeps the image action for oversized builds without exposing broken post actions", async () => {
    const { onAction } = await mount("");
    expect(screen.getByRole("button", { name: "Download PNG" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: /Share|Copy post/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Download PNG" }));
    expect(await screen.findByText(/Could not create the image/)).toBeVisible();
    expect(onAction).not.toHaveBeenCalled();
  });
});
