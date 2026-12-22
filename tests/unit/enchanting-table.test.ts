import { describe, expect, it } from "vitest";
import {
  calculateTableOdds, canEnchantAtTable, defaultTableInput, getTableOffers, TABLE_ITEMS, type TableInput,
} from "@/domain/table";
import { tableCandidates, type Candidate } from "@/domain/table/rules";
import { selectAtPower } from "@/domain/table/selection";

describe("Java enchanting table offers", () => {
  it("discards rolls below the slot minimum and caps active bookshelves at 15", () => {
    expect(getTableOffers(0)).toMatchObject([
      { levels: [1, 2], unavailable: 0 },
      { levels: [2, 3, 4, 5, 6], unavailable: 1 / 8 },
      { levels: [3, 4, 5, 6, 7, 8], unavailable: 2 / 8 },
    ]);
    expect(getTableOffers(15)).toMatchObject([
      { min: 2, max: 10, unavailable: 0 },
      { min: 6, max: 21, unavailable: 0 },
      { levels: [30], unavailable: 0 },
    ]);
  });

  it("rejects impossible inputs instead of turning them into a different roll", () => {
    for (const shelves of [-1, 0.5, 16, NaN]) expect(() => getTableOffers(shelves)).toThrow(RangeError);
    for (const override of [
      { itemId: "shield" }, { materialId: "leather" }, { slot: 4 }, { shownLevel: 29 }, { shownLevel: 0 },
    ]) {
      expect(() => calculateTableOdds({ ...defaultTableInput, ...override } as TableInput)).toThrow(RangeError);
    }
  });

  it("conditions on a displayed level and distinguishes an unavailable slot from an empty pool", () => {
    const setup = { ...defaultTableInput, shelves: 0 };
    expect(calculateTableOdds(setup).counts[0]).toBe(1 / 4);
    expect(calculateTableOdds({ ...setup, shownLevel: 3 }).counts[0]).toBe(0);
    expect(calculateTableOdds({
      itemId: "fishing_rod", materialId: "default", shelves: 0, slot: 1, shownLevel: 1,
    })).toMatchObject({ rows: [], counts: [1] });
  });

  it("distinguishes primary table items from valid anvil targets", () => {
    expect(canEnchantAtTable("sword", "sharpness")).toBe(true);
    expect(canEnchantAtTable("spear", "sharpness")).toBe(true);
    expect(canEnchantAtTable("axe", "sharpness")).toBe(false);
    expect(canEnchantAtTable("chestplate", "thorns")).toBe(true);
    expect(canEnchantAtTable("boots", "thorns")).toBe(false);
    expect(canEnchantAtTable("elytra", "unbreaking")).toBe(false);
    expect(canEnchantAtTable("book", "thorns")).toBe(true);
    expect(canEnchantAtTable("book", "mending")).toBe(false);
    expect(canEnchantAtTable("book", "wind_burst")).toBe(false);
  });
});

describe("Java enchanting table probabilities", () => {
  it("separates hint and receipt odds for the level 30 diamond pickaxe", () => {
    const { rows, counts, enchantability } = calculateTableOdds(defaultTableInput);
    expect(enchantability).toBe(10);
    expect(rows).toHaveLength(6);
    expect(counts).toHaveLength(4);
    expect(counts[1]).toBeCloseTo(0.32, 10);
    expect(counts[2]).toBeCloseTo(0.44430549, 8);
    expect(counts[3]).toBeCloseTo(0.23569451, 8);
    for (const [id, level, obtain, hint] of [
      ["efficiency", 4, 0.688543, 0.382279], ["unbreaking", 3, 0.626958, 0.318641],
      ["fortune", 3, 0.193994, 0.089721], ["silk_touch", 1, 0.161375, 0.076482],
    ] as const) {
      const row = rows.find(entry => entry.id === id && entry.level === level);
      expect(row?.obtain).toBeCloseTo(obtain, 6);
      expect(row?.hint).toBeCloseTo(hint, 6);
    }
  });

  it("accounts for removing one enchantment from multi-enchantment books", () => {
    const { counts, rows } = calculateTableOdds({ ...defaultTableInput, itemId: "book", materialId: "default" });
    expect(counts[1]).toBeCloseTo(0.79131994, 8);
    expect(counts[2]).toBeCloseTo(0.17351650, 8);
    expect(rows.find(row => row.id === "protection" && row.level === 3)?.obtain).toBeCloseTo(0.08175124, 8);
    expect(rows.some(row => row.id === "mending")).toBe(false);
  });

  it("balances total outcomes, hints and expected enchantment counts on every material", () => {
    for (const item of TABLE_ITEMS) {
      for (const material of item.materials) {
        for (const [shelves, slot] of [[0, 2], [7, 1], [15, 3]] as const) {
          const { rows, counts } = calculateTableOdds({ itemId: item.id, materialId: material.id, shelves, slot });
          expect(counts.reduce((sum, p) => sum + p, 0)).toBeCloseTo(1, 10);
          expect(rows.reduce((sum, row) => sum + row.hint, 0)).toBeCloseTo(1 - counts[0], 10);
          expect(rows.reduce((sum, row) => sum + row.obtain, 0))
            .toBeCloseTo(counts.reduce((sum, p, n) => sum + p * n, 0), 10);
        }
      }
    }
  });

  it.each([
    ["pickaxe", 35], ["boots", 25], ["trident", 35], ["chestplate", 49], ["book", 2],
  ] as const)("matches ungrouped weighted draws for %s at power %i", (itemId, power) => {
    const actual = selectAtPower(itemId, power);
    const candidates = tableCandidates(itemId, power);
    const counts = Array(actual.counts.length).fill(0);
    const totals = new Map(candidates.map(({ id }) => [id, { obtain: 0, hint: 0 }]));

    // Small pools permit a direct, independent enumeration of every draw
    // order and, for books, each possible removed enchantment.
    function draw(picked: Candidate[], available: Candidate[], level: number, chance: number) {
      const again = !available.length ? 0 : !picked.length ? 1 : Math.min(1, (level + 1) / 50);
      if (again < 1) {
        const outcomes = itemId === "book" && picked.length > 1
          ? picked.map(remove => picked.filter(entry => entry !== remove)) : [picked];
        const mass = chance * (1 - again) / outcomes.length;
        for (const kept of outcomes) {
          counts[kept.length] += mass;
          for (const entry of kept) {
            const row = totals.get(entry.id)!;
            row.obtain += mass;
            row.hint += mass / kept.length;
          }
        }
      }
      const weight = available.reduce((sum, candidate) => sum + candidate.weight, 0);
      for (const entry of available) {
        const next = available.filter(other => other !== entry && !entry.incompatibleWith.includes(other.id));
        draw([...picked, entry], next, picked.length ? Math.floor(level / 2) : level, chance * again * entry.weight / weight);
      }
    }
    draw([], candidates, power, 1);
    expect(actual.rows).toHaveLength(candidates.length);
    for (const [index, p] of counts.entries()) expect(actual.counts[index]).toBeCloseTo(p, 10);
    for (const row of actual.rows) {
      expect(row.obtain).toBeCloseTo(totals.get(row.id)!.obtain, 10);
      expect(row.hint).toBeCloseTo(totals.get(row.id)!.hint, 10);
    }
  });
});
