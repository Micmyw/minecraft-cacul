export type TableSlot = 1 | 2 | 3;

export type TableOffer = {
  slot: TableSlot;
  min: number;
  max: number;
  levels: number[];
  unavailable: number;
};

/** Each die pair has equal mass. Zero means the rolled level failed the slot's minimum. */
export function offerWeights(shelves: number, slot: TableSlot): Map<number, number> {
  if (!Number.isInteger(shelves) || shelves < 0 || shelves > 15) throw new RangeError("Choose 0 to 15 bookshelves.");
  if (![1, 2, 3].includes(slot)) throw new RangeError("Choose the top, middle or bottom slot.");
  const rolls = new Map<number, number>();
  for (let die = 1; die <= 8; die++) {
    for (let bonus = 0; bonus <= shelves; bonus++) {
      const base = die + Math.floor(shelves / 2) + bonus;
      const level = slot === 1 ? Math.max(Math.floor(base / 3), 1)
        : slot === 2 ? Math.floor(2 * base / 3) + 1
        : Math.max(base, 2 * shelves);
      const shown = level < slot ? 0 : level;
      rolls.set(shown, (rolls.get(shown) ?? 0) + 1);
    }
  }
  return rolls;
}

export function getTableOffers(shelves: number): TableOffer[] {
  return ([1, 2, 3] as const).map(slot => {
    const weights = offerWeights(shelves, slot);
    const levels = Array.from(weights.keys()).filter(level => level > 0).sort((a, b) => a - b);
    return {
      slot, min: levels[0], max: levels[levels.length - 1], levels,
      unavailable: (weights.get(0) ?? 0) / (8 * (shelves + 1)),
    };
  });
}
