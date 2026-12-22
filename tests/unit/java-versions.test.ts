import { describe, expect, it } from "vitest";
import type { SolveRequest } from "@/domain/enchanting/types";
import { solve } from "@/domain/enchanting/solver";
import { validateSolveRequest } from "@/domain/enchanting/validation";
import { createDefaultPlannerDrafts } from "@/lib/local-storage";
import {
  decodePlanState,
  encodePlanState,
  parsePlanStateObject,
  planStateToSolveRequest,
} from "@/lib/share-state";
import { createCatalogSnapshot } from "@/workers/protocol";
import { ingredient, request } from "../fixtures/ingredients";
import { java262MixedBookFixtures } from "../fixtures/java-26.2-mixed-books";

const newVersion = "26.4.1";
const legacyQuick = {
  schemaVersion: 1 as const,
  plannerMode: "quick" as const,
  optimizeMode: "least-total-levels" as const,
  targetItemId: "pickaxe",
  enchantments: [{ enchantmentId: "silk_touch", level: 1 }],
};

function rawShare(value: unknown): string {
  return `v1.${btoa(JSON.stringify(value)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "")}`;
}

describe("versioned Java plans", () => {
  it("starts both new drafts on 26.4.1 and writes an explicit version into new links", () => {
    const drafts = createDefaultPlannerDrafts();
    expect(drafts.quick).toMatchObject({ gameVersion: newVersion });
    expect(drafts.inventory).toMatchObject({ gameVersion: newVersion });
    const restored = decodePlanState(encodePlanState(legacyQuick), createCatalogSnapshot());
    expect(restored).toMatchObject({ ok: true, state: { gameVersion: newVersion } });
    expect(planStateToSolveRequest(legacyQuick).gameVersion).toBe(newVersion);
  });

  it("restores a pre-version-field link as 26.2 without silently upgrading its rules", () => {
    const restored = decodePlanState(rawShare(legacyQuick), createCatalogSnapshot());
    expect(restored).toMatchObject({ ok: true, state: { gameVersion: "26.2" } });
    if (!restored.ok) return;
    expect(planStateToSolveRequest(restored.state).gameVersion).toBe("26.2");
    expect(decodePlanState(encodePlanState(restored.state))).toEqual(restored);
  });

  it.each(["26.2", "26.3", "26.4", "26.4.1"])("preserves explicit %s through a shared plan and solve request", (version) => {
    const restored = decodePlanState(rawShare({ ...legacyQuick, gameVersion: version }), createCatalogSnapshot());
    expect(restored).toMatchObject({ ok: true, state: { gameVersion: version } });
    if (!restored.ok) return;
    expect(planStateToSolveRequest(restored.state).gameVersion).toBe(version);
    expect(decodePlanState(encodePlanState(restored.state))).toEqual(restored);
  });

  it.each(["26.4.2", "26.4.1-rc-4", "bedrock", "", null, 26.3])("rejects unsupported serialized game version %s even without a catalog", (gameVersion) => {
    expect(parsePlanStateObject({ ...legacyQuick, gameVersion }, true)).toMatchObject({
      ok: false,
      error: expect.stringContaining("game version"),
    });
  });

  it("accepts the latest verified rules and rejects an unknown version before solving", async () => {
    expect(validateSolveRequest(request({ gameVersion: newVersion }))).toEqual([]);
    const unknown = { ...request(), gameVersion: "26.4.2" } as unknown as SolveRequest;
    expect(await solve(unknown)).toMatchObject({ status: "invalid-input" });
  });
});

describe.each(["26.3", "26.4", "26.4.1"] as const)("Java %s anvil rules", (gameVersion) => {
  it.each(java262MixedBookFixtures)("preserves mixed-book behavior: $name", async ({ target, book, expected }) => {
    const result = await solve(request({ gameVersion, target, sacrifices: [book] }));
    expect(result.status).toBe(expected.outcome);
    if (result.status !== "success") return;
    expect(result.totalLevels).toBe(expected.levelCost);
    expect(result.steps[0].result.enchantments).toEqual(expected.enchantments);
    if (expected.warningIncludes) expect(result.warnings.join(" ")).toContain(expected.warningIncludes);
  });

  it("rejects mutually exclusive pickaxe books", async () => {
    const result = await solve(request({
      gameVersion,
      target: ingredient({ id: "target", kind: "target", itemId: "pickaxe" }),
      sacrifices: [
        ingredient({ id: "fortune", kind: "book", enchantments: [{ enchantmentId: "fortune", level: 3 }] }),
        ingredient({ id: "silk", kind: "book", enchantments: [{ enchantmentId: "silk_touch", level: 1 }] }),
      ],
    }));
    expect(result).toMatchObject({ status: "invalid-input", errors: [expect.stringContaining("cannot be used together")] });
  });

  it.each([
    { incoming: "efficiency", level: 1, cost: 39, status: "success" },
    { incoming: "mending", level: 1, cost: 40, status: "no-legal-plan" },
  ])("keeps the 39/40 Survival boundary at $cost", async ({ incoming, level, cost, status }) => {
    const result = await solve(request({
      gameVersion,
      target: ingredient({ id: "target", kind: "target", itemId: "pickaxe", priorWork: 5 }),
      sacrifices: [ingredient({
        id: "book",
        kind: "book",
        priorWork: 3,
        enchantments: [{ enchantmentId: incoming, level }],
      })],
    }));
    expect(result.status).toBe(status);
    const steps = result.status === "success" ? result.steps : result.status === "no-legal-plan" ? result.blockingSteps : [];
    expect(steps[0]?.levelCost).toBe(cost);
  });
});
