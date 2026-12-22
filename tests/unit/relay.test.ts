import { describe, expect, it } from "vitest";
import { getExamplePlan } from "@/features/planner/example-plans";
import { canPlayRelay, decodeRelay, encodeRelay, playRelay, type Move } from "@/features/sharing/relay";
import { createDefaultPlannerDrafts } from "@/lib/local-storage";
import { createCatalogSnapshot } from "@/workers/protocol";

const catalog = createCatalogSnapshot();
const pickaxe = getExamplePlan("fortune_pickaxe").state;
const boots = getExamplePlan("survival_boots").state;
const best: Move[] = [[0, 2], [3, 4], [0, 3], [0, 1]];
const sequential: Move[] = [[0, 1], [0, 2], [0, 3], [0, 4]];
const link = "#relay=v1-26.4.1-pickaxe-efficiency5-fortune3-unbreaking3-mending1-02340301";

describe("Anvil relay", () => {
  it("keeps original slot numbers, partial progress and the actual left and right inputs", () => {
    const partial = playRelay(pickaxe, best.slice(0, 2));
    expect(partial.items.map((item) => item.slot)).toEqual([0, 1, 3]);
    expect(partial).toMatchObject({ complete: false, total: 8 });
    expect(partial.steps.map((step) => step.levelCost)).toEqual([6, 2]);
    const game = playRelay(pickaxe, best);
    expect(game.steps[2].right).toEqual(partial.steps[1].result);
    expect(game.items[0].ingredient.enchantments).toHaveLength(4);
    expect(game).toMatchObject({ complete: true, total: 23 });
    expect(playRelay(pickaxe, sequential)).toMatchObject({ total: 27 });
    expect(playRelay(pickaxe, []).items).toHaveLength(5);
  });

  it("rejects invalid slot pairs and the reuse of consumed books", () => {
    const illegal: Move[][] = [
      [[1, 0]], [[3, 3]], [[0, 5]], [[1.5, 2]], [[4, 2], [0, 2]], [[1, 2], [2, 4]],
    ];
    for (const moves of illegal) expect(() => playRelay(pickaxe, moves)).toThrow();
    expect(() => encodeRelay(pickaxe, best.slice(0, 3))).toThrow(/Finish/);
  });

  it("enforces Survival's limit per merge even if the total cost is higher", () => {
    // The last merge costs 31 + 1 in prior work, plus Depth Strider III and Unbreaking.
    const moves: Move[] = [[0, 1], [0, 2], [0, 4], [0, 5], [0, 7], [3, 6], [0, 3]];
    const withUnbreaking = (level: number) => ({
      ...boots,
      enchantments: boots.enchantments.map((book) =>
        book.enchantmentId === "unbreaking" ? { ...book, level } : book,
      ),
    });
    const legal = withUnbreaking(1);
    const game = playRelay(legal, moves);
    expect(game.steps.at(-1)?.levelCost).toBe(39);
    const hash = encodeRelay(legal, moves);
    expect(decodeRelay(hash, catalog)?.score).toBe(game.total);
    expect(decodeRelay(hash.replace("unbreaking1", "unbreaking2"), catalog)).toBeNull();
    expect(() => playRelay(withUnbreaking(2), moves)).toThrow(/Too Expensive/);
    expect(() => encodeRelay(withUnbreaking(2), moves)).toThrow(/Too Expensive/);
  });

  it("accepts 2–8 compatible Quick books and rejects other inputs", () => {
    expect(canPlayRelay(createDefaultPlannerDrafts().inventory, catalog)).toBe(false);
    expect(canPlayRelay({ ...pickaxe, enchantments: pickaxe.enchantments.slice(0, 1) }, catalog)).toBe(false);
    expect(canPlayRelay({ ...pickaxe, enchantments: pickaxe.enchantments.slice(0, 2) }, catalog)).toBe(true);
    const eight = [...boots.enchantments, { enchantmentId: "binding_curse", level: 1 }];
    const nine = [...eight, { enchantmentId: "vanishing_curse", level: 1 }];
    expect(canPlayRelay({ ...boots, enchantments: eight }, catalog)).toBe(true);
    expect(canPlayRelay({ ...boots, enchantments: nine }, catalog)).toBe(false);
    const conflict = {
      ...pickaxe,
      enchantments: [...pickaxe.enchantments, { enchantmentId: "silk_touch", level: 1 }],
    };
    expect(canPlayRelay(conflict, catalog)).toBe(false);
    expect(() => playRelay(conflict, [])).toThrow();
  });

  it("replays compact versioned links without trusting a submitted score or exposing the solution", () => {
    expect(encodeRelay(pickaxe, best)).toBe(link);
    const plan = { ...pickaxe, gameVersion: "26.4.1" };
    expect(decodeRelay(link, catalog)).toEqual({ plan, score: 23 });
    expect(decodeRelay(encodeRelay(pickaxe, sequential), catalog)).toEqual({ plan, score: 27 });
    const old = encodeRelay({ ...pickaxe, gameVersion: "26.2", optimizeMode: "preserve-future-work" }, best);
    expect(decodeRelay(old, catalog)).toEqual({ plan: { ...pickaxe, gameVersion: "26.2" }, score: 23 });
  });

  it.each(["26.2", "26.3", "26.4", "26.4.1"] as const)("replays and reshares %s with its original version", (gameVersion) => {
    const hash = link.replace("26.4.1", gameVersion);
    const decoded = decodeRelay(hash, catalog);
    expect(decoded).toEqual({ plan: { ...pickaxe, gameVersion }, score: 23 });
    const reshared = encodeRelay(decoded!.plan, best, true);
    expect(reshared).toBe(hash.replace("v1-", "v1r-"));
    expect(decodeRelay(reshared, catalog)).toEqual(decoded);
  });

  it("rejects broken links, unavailable items, implausible scores and incompatible books", () => {
    const invalid = [
      "", link.slice(1), link.slice(0, -2), link + "99", link + "-1", link + "1".repeat(256),
      link.replace("v1", "v2"), link.replace("26.4.1", "26.4.2"), link.replace("pickaxe", "helmet"),
      link.replace("efficiency5", "mending1"), link.replace("fortune3", "fortune4"),
      link.replace("efficiency5", "silk_touch1"), link.replace("efficiency5", "unknown1"),
      link.replace("02340301", "02020301"), link.replace("02340301", "02340300"),
      link.replace("02340301", "023403 1"), link.replace("02340301", "02340309"),
    ];
    for (const hash of invalid) expect(decodeRelay(hash, catalog)).toBeNull();
    expect(decodeRelay(link, { ...catalog, items: [] })).toBeNull();
  });
});
