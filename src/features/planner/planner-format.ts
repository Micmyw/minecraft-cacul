import type { CombineStep, Ingredient } from "@/domain/enchanting/types";
import type { CatalogSnapshot } from "@/workers/protocol";

export const romanLevels = ["", "I", "II", "III", "IV", "V"];

export function formatIngredient(
  ingredient: Ingredient,
  catalog: CatalogSnapshot,
): string {
  const base =
    ingredient.kind === "book"
      ? ingredient.enchantments.length > 1
        ? "Combined Book"
        : "Book"
      : catalog.items.find((item) => item.id === ingredient.itemId)?.name ?? "Item";
  const enchantments = ingredient.enchantments.map((enchantment) => {
    const name = catalog.enchantments.find((item) => item.id === enchantment.enchantmentId)?.name ?? enchantment.enchantmentId;
    return `${name} ${romanLevels[enchantment.level] ?? enchantment.level}`;
  });
  return enchantments.length > 0 ? `${base} — ${enchantments.join(", ")}` : base;
}

export function stepSources(steps: readonly CombineStep[]) {
  const outputs = new Map<string, number>();
  return steps.map((step, index) => {
    const left = outputs.get(step.left.id);
    const right = outputs.get(step.right.id);
    outputs.set(step.result.id, index + 1);
    return { left, right };
  });
}

export function slotOrigin(item: Ingredient, source: number | undefined, bookIds: string[]) {
  if (source) return `From step ${source}`;
  const index = bookIds.indexOf(item.id);
  return index >= 0 ? `Book ${index + 1}` : "";
}

export function formatStepsForClipboard(
  steps: readonly CombineStep[],
  catalog: CatalogSnapshot,
  bookIds: string[] = [],
): string {
  const sources = stepSources(steps);
  const slot = (item: Ingredient, source?: number) => {
    const origin = slotOrigin(item, source, bookIds);
    return (origin ? `[${origin}] ` : "") + formatIngredient(item, catalog);
  };
  return steps
    .map(
      (step, index) =>
        `Step ${index + 1}\nLeft slot: ${slot(step.left, sources[index].left)}\nLeft prior work: ${step.left.priorWork}\nRight slot: ${slot(step.right, sources[index].right)}\nRight prior work: ${step.right.priorWork}\nCost: ${step.levelCost} levels${step.legalInSurvival ? "" : " — Too Expensive"}\nResult: ${formatIngredient(step.result, catalog)}\nNew prior work: ${step.result.priorWork}`,
    )
    .join("\n\n");
}
