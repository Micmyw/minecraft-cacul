import { packedIceRecipes, regularIceSlots, type IceProduct, type IceRecipe } from "@/content/packed-ice-guide";

export const maxIceQuantity = 99999;

export function iceRecipe(id: IceProduct) {
  const recipe = packedIceRecipes.find((row) => row.id === id);
  if (!recipe) throw new Error("Missing Packed Ice crafting recipe.");
  return recipe;
}

type Batch = {
  recipe: IceRecipe;
  batches: number;
  consumed: number;
  made: number;
  spare: number;
};

// Compare two independent routes from raw Packed Ice. Round each upstream
// batch separately. A chiseled block can leave both bricks and slabs over.
export function iceMaterials(id: IceProduct, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > maxIceQuantity) return null;
  const steps: Batch[] = [];
  const final = iceRecipe(id);
  function craft(recipe: IceRecipe, needed: number) {
    const batches = Math.ceil(needed / recipe.yield);
    const consumed = batches * recipe.slots.length;
    const made = batches * recipe.yield;
    if (recipe.input !== "ice") craft(iceRecipe(recipe.input), consumed);
    steps.push({ recipe, batches, consumed, made, spare: made - needed });
  }
  craft(final, quantity);

  const table = steps[0].consumed;
  const cutter = Math.ceil(quantity / final.cutter.raw);
  const cutterSpare = cutter * final.cutter.raw - quantity;
  // Convert only after rounding each route to whole Packed Ice inputs.
  const tableIce = table * regularIceSlots.length;
  const cutterIce = cutter * regularIceSlots.length;
  return { steps, table, cutter, cutterSpare, saved: table - cutter, tableIce, cutterIce };
}
