import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  LEGACY_SAVED_PLAN_KEY,
  SAVED_PLAN_KEY,
  clearSavedPlan,
  createDefaultPlannerDrafts,
  loadSavedPlan,
  savePlan,
  type PlannerDraftsV2,
} from "@/lib/local-storage";
import { createCatalogSnapshot } from "@/workers/protocol";

const catalog = createCatalogSnapshot();

function drafts(): PlannerDraftsV2 {
  const value = createDefaultPlannerDrafts();
  return {
    ...value,
    quick: {
      ...value.quick,
      targetItemId: "sword",
      enchantments: [{ enchantmentId: "mending", level: 1 }],
    },
    inventory: {
      ...value.inventory,
      target: { ...value.inventory.target, itemId: "pickaxe", priorWork: 2 },
    },
  };
}

describe("saved planner drafts", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("restores independent incomplete Quick and Inventory drafts", () => {
    const value = drafts();
    expect(savePlan(value)).toEqual({ ok: true });
    expect(loadSavedPlan(catalog)).toEqual(value);
  });

  it("validates stored ids and levels against the active catalog", () => {
    const value = drafts();
    localStorage.setItem(
      SAVED_PLAN_KEY,
      JSON.stringify({
        ...value,
        quick: { ...value.quick, targetItemId: "removed-item" },
      }),
    );
    expect(loadSavedPlan(catalog)).toBeNull();

    localStorage.setItem(
      SAVED_PLAN_KEY,
      JSON.stringify({
        ...value,
        quick: {
          ...value.quick,
          enchantments: [{ enchantmentId: "mending", level: 2 }],
        },
      }),
    );
    expect(loadSavedPlan(catalog)).toBeNull();
  });

  it("migrates a catalog-valid legacy active plan without inventing the other draft", () => {
    const legacy = { ...drafts().quick };
    delete legacy.gameVersion;
    localStorage.setItem(LEGACY_SAVED_PLAN_KEY, JSON.stringify(legacy));
    const restored = loadSavedPlan(catalog);

    expect(restored?.plannerMode).toBe("quick");
    expect(restored?.quick).toEqual({ ...legacy, gameVersion: "26.2" });
    expect(restored?.inventory).toEqual(createDefaultPlannerDrafts().inventory);
  });

  it("retains the 26.2 rules for both pre-version-field v2 drafts", () => {
    const legacy = drafts();
    delete legacy.quick.gameVersion;
    delete legacy.inventory.gameVersion;
    localStorage.setItem(SAVED_PLAN_KEY, JSON.stringify(legacy));
    expect(loadSavedPlan(catalog)).toMatchObject({
      quick: { gameVersion: "26.2", targetItemId: "sword" },
      inventory: { gameVersion: "26.2", target: { itemId: "pickaxe", priorWork: 2 } },
    });
  });

  it("stores an explicit 26.4.1 for newly constructed drafts that omit the optional field", () => {
    const value = drafts();
    delete value.quick.gameVersion;
    delete value.inventory.gameVersion;
    expect(savePlan(value)).toEqual({ ok: true });
    expect(loadSavedPlan(catalog)).toMatchObject({
      quick: { gameVersion: "26.4.1" },
      inventory: { gameVersion: "26.4.1" },
    });
    expect(JSON.parse(localStorage.getItem(SAVED_PLAN_KEY)!)).toMatchObject({
      quick: { gameVersion: "26.4.1" },
      inventory: { gameVersion: "26.4.1" },
    });
  });

  it.each([
    ["26.4.1", "26.2"],
    ["26.3", "26.4"],
  ] as const)("round trips independent Quick %s and Inventory %s drafts", (quick, inventory) => {
    const value = drafts();
    value.quick.gameVersion = quick;
    value.inventory.gameVersion = inventory;
    expect(savePlan(value)).toEqual({ ok: true });
    expect(loadSavedPlan(catalog)).toEqual(value);
  });

  it("rejects an unknown stored game version", () => {
    const value = drafts();
    localStorage.setItem(SAVED_PLAN_KEY, JSON.stringify({
      ...value,
      quick: { ...value.quick, gameVersion: "26.4.2" },
    }));
    expect(loadSavedPlan(catalog)).toBeNull();
  });

  it("contains quota and privacy-mode write failures", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });

    expect(savePlan(drafts())).toEqual({
      ok: false,
      error: "Your plan could not be saved in this browser.",
    });
  });

  it("ignores malformed storage and clears both storage versions", () => {
    localStorage.setItem(SAVED_PLAN_KEY, "broken");
    localStorage.setItem(LEGACY_SAVED_PLAN_KEY, "broken");
    expect(loadSavedPlan(catalog)).toBeNull();
    expect(clearSavedPlan()).toEqual({ ok: true });
    expect(localStorage.length).toBe(0);
  });
});
