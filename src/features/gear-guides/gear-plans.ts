import { loadoutPresets, type LoadoutPresetId } from "@/content/loadout-presets";
import { formatEnchantmentLevel } from "@/domain/enchanting/combine";
import { priorWorkPenalty } from "@/domain/enchanting/prior-work";
import { solve } from "@/domain/enchanting/solver";
import type { EnchantmentLevel, Ingredient } from "@/domain/enchanting/types";
import { encodePlanState, planStateToSolveRequest } from "@/lib/share-state";

type Edit = {
  replace?: readonly [id: string, withBook: EnchantmentLevel];
  omit?: string;
};

// Run the same exact solver as the workbench during static rendering. Send the
// client only the slot labels, costs and a link for each supported choice.
export async function makeGearPlan(id: LoadoutPresetId, { replace, omit }: Edit = {}) {
  const preset = loadoutPresets.find((entry) => entry.id === id);
  if (!preset) throw new Error(`Missing guide preset ${id}`);
  const target = preset.itemLabel;
  const state = {
    ...preset.state,
    enchantments: preset.state.enchantments
      .filter((book) => book.enchantmentId !== omit)
      .map((book) => replace && book.enchantmentId === replace[0] ? replace[1] : book),
  };
  const request = planStateToSolveRequest(state);
  const result = await solve(request);
  if (result.status !== "success" || !result.legalInSurvival || result.quality !== "exact-optimal") {
    throw new Error(`No verified Survival order for ${id}`);
  }
  const outputs = new Map<string, number>();
  function label(input: Ingredient) {
    const from = outputs.get(input.id);
    const name = input.kind === "target" ? target : "Book";
    if (from) return `${name} from step ${from}`;
    return input.kind === "target" ? `Fresh ${name.toLowerCase()}` : formatEnchantmentLevel(input.enchantments[0]);
  }
  const steps = result.steps.map(({ left, right, result, levelCost }, index) => {
    const step = { left: label(left), right: label(right), cost: levelCost, isBook: result.kind === "book" };
    outputs.set(result.id, index + 1);
    return step;
  });
  return {
    itemId: state.targetItemId,
    // A modified loadout keeps the guide source but cannot claim the original preset.
    presetId: replace || omit ? undefined : preset.id,
    href: `/#plan=${encodePlanState(state)}`,
    books: state.enchantments.map(formatEnchantmentLevel),
    steps,
    total: result.totalLevels,
    peak: result.highestStepCost,
    penalty: priorWorkPenalty(result.finalPriorWork),
  };
}

export type GearPlan = Awaited<ReturnType<typeof makeGearPlan>>;
export type GearOption = {
  name: string;
  purpose: string;
  full: GearPlan;
  lighter?: GearPlan;
};
