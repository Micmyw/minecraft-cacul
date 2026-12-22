import { describe, expect, it } from "vitest";
import { DEFAULT_GAME_VERSION } from "@/data/java/versions";
import type { InventoryPlanStateV1, QuickPlanStateV1 } from "@/domain/enchanting/types";
import { getExamplePlan } from "@/features/planner/example-plans";
import { decodeBuild, encodeBuild } from "@/features/sharing/build-link";
import { createCatalogSnapshot } from "@/workers/protocol";
import { ingredient } from "../fixtures/ingredients";

const catalog = createCatalogSnapshot();
const quick: QuickPlanStateV1 = {
  ...getExamplePlan("fortune_pickaxe").state,
  gameVersion: "26.2",
};

const inventory: InventoryPlanStateV1 = {
  schemaVersion: 1,
  gameVersion: "26.3",
  plannerMode: "inventory",
  optimizeMode: "preserve-future-work",
  target: ingredient({
    kind: "target", id: "private target", priorWork: 1,
    enchantments: [{ enchantmentId: "sharpness", level: 3 }],
  }),
  sacrifices: [
    ingredient({
      kind: "book", id: "z secret book", priorWork: 2,
      enchantments: [{ enchantmentId: "power", level: 5 }, { enchantmentId: "mending", level: 1 }],
    }),
    ingredient({
      kind: "book", id: "a@example.invalid", priorWork: 0,
      enchantments: [{ enchantmentId: "sharpness", level: 3 }],
    }),
  ],
};

describe("build links", () => {
  it.each(["26.2", "26.3", "26.4", "26.4.1"] as const)("preserves %s in both build formats", (gameVersion) => {
    for (const state of [quick, inventory]) {
      const hash = encodeBuild({ ...state, gameVersion });
      const restored = decodeBuild(hash, catalog);
      expect(restored?.gameVersion).toBe(gameVersion);
      expect(encodeBuild(restored!)).toBe(hash);
    }
  });

  it("keeps Quick builds short, versioned and usable as URL fragments", () => {
    const hash = encodeBuild(quick);
    expect(hash).toBe("#build=v1-26.2-ql-pickaxe-efficiency5-fortune3-unbreaking3-mending1-n4");
    expect(decodeBuild(new URL("/" + hash, "http://localhost").hash, catalog)).toEqual(quick);
    const example = getExamplePlan("maxed_sword").state;
    expect(decodeBuild(encodeBuild(example), catalog)).toEqual({ ...example, gameVersion: DEFAULT_GAME_VERSION });
  });

  it("replaces private IDs with stable ranks and preserves book order, prior work and mixed books", () => {
    const withExtras = { ...inventory, guide_source: "private", notes: "secret", player: "nickname" };
    const hash = encodeBuild(withExtras);
    expect(hash).not.toMatch(/private|secret|nickname|example|guide_source|notes|player/u);
    const state = decodeBuild(hash, catalog);
    expect(state).toEqual({
      ...inventory,
      target: { ...inventory.target, id: "s01" },
      sacrifices: [
        { ...inventory.sacrifices[0], id: "s02" },
        { ...inventory.sacrifices[1], id: "s00" },
      ],
    });
    expect(encodeBuild(state!)).toBe(hash);
  });

  it("supports a fresh target and 32 mixed books but fails clearly for oversized builds", () => {
    const full: InventoryPlanStateV1 = {
      ...inventory,
      target: ingredient({ id: "target", kind: "target" }),
      sacrifices: Array.from({ length: 32 }, (_, i) => ({ ...inventory.sacrifices[0], id: "book-" + i })),
    };
    const hash = encodeBuild(full);
    expect(hash.length).toBeLessThan(1_000);
    const restored = decodeBuild(hash, catalog);
    expect(restored?.plannerMode === "inventory" && restored.sacrifices).toHaveLength(32);
    expect(encodeBuild(restored!)).toBe(hash);
    const tooLong = full.sacrifices.map((book) => ({
      ...book,
      enchantments: [...book.enchantments, ...["projectile_protection", "depth_strider", "quick_charge"].map(
        (enchantmentId) => ({ enchantmentId, level: 1 }),
      )],
    }));
    expect(() => encodeBuild({ ...full, sacrifices: tooLong })).toThrow(/too long/u);
  });

  it("does not encode unknown free text as an item or an enchantment", () => {
    expect(() => encodeBuild({ ...quick, targetItemId: "secret" })).toThrow();
    expect(() => encodeBuild({ ...quick, enchantments: [{ enchantmentId: "secret", level: 1 }] })).toThrow();
  });

  it.each([
    "", "#build=", "#plan=v1.abc", "#build=v2-26.3-ql-sword-mending1-n1",
    "#build=v1-26.3-ql-sword-" + "a".repeat(10_000) + "1-n1",
    "#build=v1-26.3-ql-sword-mending1-n1&foo=bar",
    "#build=v1-26.3-ql-sword-mending1",
    "#build=v1-26.3-ql-sword-mending1-n2",
    "#build=v1-26.3-ql-sword-n0",
    "#build=v1-26.3-ql-sword--n1",
    "#build=v1-26.4.2-ql-sword-mending1-n1",
    "#build=v1-26.3-qx-sword-mending1-n1",
    "#build=v1-26.3-ql-fake-mending1-n1",
    "#build=v1-26.3-ql-sword-mending2-n1",
    "#build=v1-26.3-ql-sword-mending01-n1",
    "#build=v1-26.3-ql-sword-unknown1-n1",
    "#build=v1-26.3-ql-sword-power1-n1",
    "#build=v1-26.3-ql-sword-smite1-sharpness1-n2",
    "#build=v1-26.3-ql-sword-smite1-smite1-n2",
    "#build=v1-26.3-il-sword-1_0-0_0-n2",
    "#build=v1-26.3-il-sword-0_0-0_0.mending1-n2",
    "#build=v1-26.3-il-sword-2_0-0_0.mending1-n2",
    "#build=v1-26.3-il-sword-1_21-0_0.mending1-n2",
    "#build=v1-26.3-il-sword-1_0-0_0.power1-n2",
    "#build=v1-26.3-il-sword-0_0-n1",
  ])("rejects damaged or invalid links case %#", (hash) => {
    expect(decodeBuild(hash, catalog)).toBeNull();
  });
});
