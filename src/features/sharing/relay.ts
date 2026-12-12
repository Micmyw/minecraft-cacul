import { DEFAULT_GAME_VERSION, isSupportedGameVersion } from "@/data/java/versions";
import { combineIngredients } from "@/domain/enchanting/combine";
import type {
  CatalogSnapshot,
  CombineStep,
  PlanStateV1,
  QuickPlanStateV1,
} from "@/domain/enchanting/types";
import { parsePlanStateObject, planStateToSolveRequest } from "@/lib/share-state";
import { createCatalogSnapshot } from "@/workers/protocol";

// Slot 0 holds the target. Books keep their original 1-based numbers after merges.
export type Move = [left: number, right: number];

const PREFIX = "#relay=v1-";
const RESHARE_PREFIX = "#relay=v1r-";
const MAX_HASH_LENGTH = 256;
const catalogForPlay = createCatalogSnapshot();

export function canPlayRelay(
  state: PlanStateV1,
  catalog: CatalogSnapshot,
): state is QuickPlanStateV1 {
  return state.plannerMode === "quick" &&
    state.enchantments.length >= 2 &&
    state.enchantments.length <= 8 &&
    parsePlanStateObject(state, true, catalog).ok;
}

export function playRelay(plan: QuickPlanStateV1, moves: readonly Move[]) {
  if (!canPlayRelay(plan, catalogForPlay)) {
    throw new Error("Choose 2–8 compatible books in Quick Plan to play.");
  }
  const { target, sacrifices, survivalMaxStepCost } = planStateToSolveRequest(plan);
  const items = [target, ...sacrifices].map((ingredient, slot) => ({ slot, ingredient }));
  const steps: CombineStep[] = [];
  let total = 0;

  for (const move of moves) {
    const left = items.find((item) => item.slot === move[0]);
    const right = items.find((item) => item.slot === move[1]);
    if (move.length !== 2 || !left || !right || left === right || right.slot === 0) {
      throw new Error("Choose two different available items with a book on the right.");
    }
    const outcome = combineIngredients(left.ingredient, right.ingredient, survivalMaxStepCost);
    if (!outcome || outcome.warnings.length) throw new Error("These items cannot be combined.");
    if (!outcome.legalInSurvival) throw new Error("Too Expensive! Each merge must cost 39 levels or less.");
    steps.push({
      id: `step-${steps.length + 1}`,
      left: left.ingredient,
      right: right.ingredient,
      result: outcome.result,
      levelCost: outcome.levelCost,
      legalInSurvival: outcome.legalInSurvival,
    });
    total += outcome.levelCost;
    left.ingredient = outcome.result;
    items.splice(items.indexOf(right), 1);
  }

  return { items, steps, total, complete: items.length === 1 };
}

// Use stable item and enchantment IDs, independent of catalog ordering. V1 uses
// one digit per level and slot. The score is derived locally, never serialized.
export function encodeRelay(plan: QuickPlanStateV1, moves: readonly Move[], reshared = false): string {
  if (!playRelay(plan, moves).complete) throw new Error("Finish the challenge before sharing.");
  return (reshared ? RESHARE_PREFIX : PREFIX) + [
    plan.gameVersion ?? DEFAULT_GAME_VERSION,
    plan.targetItemId,
    ...plan.enchantments.map(({ enchantmentId, level }) => enchantmentId + level),
    moves.flat().join(""),
  ].join("-");
}

export function isResharedRelay(hash: string) {
  return hash.startsWith(RESHARE_PREFIX);
}

export function decodeRelay(
  hash: string,
  catalog: CatalogSnapshot,
): { plan: QuickPlanStateV1; score: number } | null {
  const prefix = isResharedRelay(hash) ? RESHARE_PREFIX : PREFIX;
  if (hash.length > MAX_HASH_LENGTH || !hash.startsWith(prefix)) return null;
  const [gameVersion, targetItemId, ...books] = hash.slice(prefix.length).split("-");
  const pairs = books.pop();
  if (
    !isSupportedGameVersion(gameVersion) || !targetItemId ||
    !pairs || pairs.length !== books.length * 2 || /[^0-8]/u.test(pairs) ||
    !books.every((token) => /^[a-z_]+[1-9]$/u.test(token))
  ) return null;

  const plan: QuickPlanStateV1 = {
    schemaVersion: 1,
    plannerMode: "quick",
    optimizeMode: "least-total-levels",
    gameVersion,
    targetItemId,
    enchantments: books.map((token) => ({
      enchantmentId: token.slice(0, -1),
      level: Number(token.at(-1)),
    })),
  };
  if (!canPlayRelay(plan, catalog)) return null;
  const moves: Move[] = books.map((_, index) => [
    Number(pairs[2 * index]),
    Number(pairs[2 * index + 1]),
  ]);
  try {
    const game = playRelay(plan, moves);
    return game.complete ? { plan, score: game.total } : null;
  } catch {
    return null;
  }
}
