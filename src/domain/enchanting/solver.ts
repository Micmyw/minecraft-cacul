import { formatEnchantmentLevel } from "./combine";
import { calculateSequentialBaseline } from "./sequential-baseline";
import { solveExact } from "./solver-exact";
import { solveHeuristic } from "./solver-heuristic";
import {
  finalizeSteps,
  type SearchControl,
} from "./search-common";
import {
  EXACT_SEARCH_MAX_INGREDIENTS,
  type EnchantmentLevel,
  type PlanQuality,
  type SolveRequest,
  type SolveResult,
} from "./types";
import { validateSolveRequest } from "./validation";

function uniqueWarnings(warnings: string[]): string[] {
  return [...new Set(warnings)];
}

function describeDifferences(optimized: EnchantmentLevel[], sequential: EnchantmentLevel[]) {
  // Different merge orders can upgrade duplicate books to different levels.
  const changed = (source: EnchantmentLevel[], other: EnchantmentLevel[]) =>
    source
      .filter(({ enchantmentId, level }) =>
        !other.some((entry) => entry.enchantmentId === enchantmentId && entry.level === level),
      )
      .map(formatEnchantmentLevel)
      .join(", ");
  const planned = changed(optimized, sequential);
  const original = changed(sequential, optimized);
  if (planned && original) {
    return `The optimized plan gives ${planned}. The sequential order gives ${original}.`;
  }
  if (planned) return `Only the optimized plan gives ${planned}.`;
  if (original) return `Only the sequential order gives ${original}.`;
  return null;
}

export async function solve(
  request: SolveRequest,
  control: SearchControl = {},
): Promise<SolveResult> {
  const errors = validateSolveRequest(request);
  if (errors.length > 0) return { status: "invalid-input", errors };

  const exactSearch =
    request.sacrifices.length <= EXACT_SEARCH_MAX_INGREDIENTS;
  const quality: PlanQuality = exactSearch ? "exact-optimal" : "best-found";
  const startedAt = performance.now();
  const outcome = exactSearch
    ? await solveExact(request, control)
    : await solveHeuristic(request, control);
  const statistics = {
    exploredStates: outcome.exploredStates,
    elapsedMs: Math.max(0, performance.now() - startedAt),
    exactSearch,
  };

  if (outcome.solution) {
    const solution = outcome.solution;
    const baseline = calculateSequentialBaseline(request);
    const baselineTotalLevels = baseline.totalLevels;
    const sequentialResult = baseline.steps.at(-1)?.result;
    const differences = baseline.legalInSurvival && sequentialResult
      ? describeDifferences(solution.ingredient.enchantments, sequentialResult.enchantments)
      : null;
    const warnings = [...solution.warnings];
    if (differences) warnings.push(differences);
    if (!exactSearch) {
      warnings.push(
        "This plan is the best deterministic result found; it is not a mathematical proof of the cheapest order.",
      );
    }
    if (!baseline.legalInSurvival) {
      warnings.push("The sequential order reaches Too Expensive.");
    }
    return {
      status: "success",
      quality,
      steps: finalizeSteps(solution),
      totalLevels: solution.totalLevels,
      highestStepCost: solution.highestStepCost,
      finalPriorWork: solution.ingredient.priorWork,
      legalInSurvival: solution.legal,
      baselineTotalLevels,
      levelsSaved:
        baselineTotalLevels === null || differences !== null
          ? null
          : baselineTotalLevels - solution.totalLevels,
      warnings: uniqueWarnings(warnings),
      statistics,
    };
  }

  const diagnostic = outcome.diagnostic;
  return {
    status: "no-legal-plan",
    quality,
    blockingSteps: diagnostic ? finalizeSteps(diagnostic) : [],
    warnings: uniqueWarnings([
      ...(diagnostic?.warnings ?? []),
      exactSearch
        ? "No Survival-legal plan exists for these inputs."
        : "No Survival-legal plan was found. Reduce prior work or split the plan.",
    ]),
    statistics,
  };
}
