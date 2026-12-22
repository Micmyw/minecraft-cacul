import { TABLE_ITEMS } from "./items";
import { offerWeights, type TableSlot } from "./offers";
import { powerDistribution } from "./rules";
import { selectAtPower, type Selection } from "./selection";

export { canEnchantAtTable, TABLE_ITEMS, type TableItem, type TableMaterial } from "./items";
export { getTableOffers, type TableOffer, type TableSlot } from "./offers";

export type TableInput = {
  itemId: string;
  materialId: string;
  shelves: number;
  slot: TableSlot;
  shownLevel?: number;
};

export type TableRow = { id: string; name: string; level: number; obtain: number; hint: number };
export type TableResult = { rows: TableRow[]; counts: number[]; enchantability: number };

export const defaultTableInput: TableInput = {
  itemId: "pickaxe", materialId: "diamond", shelves: 15, slot: 3,
};

// Only validated item IDs and game-derived power values are cached. The
// returned arrays are newly allocated so UI sorting cannot affect other rolls.
const selections = new Map<string, Selection>();

/** Probabilities are fractions. Without a displayed level, counts[0] also
 * includes offers below the slot minimum. A chosen level conditions the roll. */
export function calculateTableOdds(input: TableInput): TableResult {
  const { itemId, materialId, shelves, slot, shownLevel } = input;
  const item = TABLE_ITEMS.find(entry => entry.id === itemId);
  const material = item?.materials.find(entry => entry.id === materialId);
  if (!material) throw new RangeError("Choose an enchantable item and a matching material.");
  let levels = offerWeights(shelves, slot);
  if (shownLevel !== undefined) {
    if (shownLevel < 1 || !levels.has(shownLevel)) throw new RangeError("This level cannot appear in the selected slot.");
    levels = new Map([[shownLevel, 1]]);
  }
  const { enchantability } = material;
  const counts = [0];
  const merged = new Map<string, TableRow>();
  for (const [power, probability] of powerDistribution(levels, enchantability)) {
    if (power === 0) {
      counts[0] += probability;
      continue;
    }
    const key = `${itemId}:${power}`;
    const selection = selections.get(key) ?? selectAtPower(itemId, power);
    selections.set(key, selection);
    selection.counts.forEach((share, index) => {
      counts[index] = (counts[index] ?? 0) + probability * share;
    });
    for (const { id, name, level, obtain, hint } of selection.rows) {
      const rowKey = `${id}:${level}`;
      const row = merged.get(rowKey) ?? { id, name, level, obtain: 0, hint: 0 };
      row.obtain += probability * obtain;
      row.hint += probability * hint;
      merged.set(rowKey, row);
    }
  }
  const rows = Array.from(merged.values()).sort((a, b) => b.obtain - a.obtain || a.name.localeCompare(b.name, "en"));
  return { rows, counts, enchantability };
}
