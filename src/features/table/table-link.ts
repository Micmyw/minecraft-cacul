import { defaultTableInput, getTableOffers, TABLE_ITEMS, type TableInput } from "@/domain/table";

export function tableSetupHash(input: TableInput) {
  const params = new URLSearchParams({
    item: input.itemId,
    material: input.materialId,
    shelves: String(input.shelves),
    slot: String(input.slot),
  });
  if (input.shownLevel !== undefined) params.set("level", String(input.shownLevel));
  return "#" + params.toString();
}

// Reference pages also link here with only #item=. Ignore page anchors and
// validate shared values before the probability engine receives them.
export function readTableSetup(hash: string): TableInput | undefined {
  const params = new URLSearchParams(hash.slice(1));
  const item = TABLE_ITEMS.find(({ id }) => id === params.get("item"));
  if (!item) return;
  const material = item.materials.find(({ id }) => id === params.get("material"))
    ?? item.materials.find(({ id }) => id === defaultTableInput.materialId)
    ?? item.materials[0];
  const rawShelves = params.get("shelves") ?? "";
  const shelves = /^(?:[0-9]|1[0-5])$/u.test(rawShelves) ? Number(rawShelves) : defaultTableInput.shelves;
  const offers = getTableOffers(shelves);
  const offer = offers.find(({ slot }) => String(slot) === params.get("slot")) ?? offers[defaultTableInput.slot - 1];
  const shownLevel = offer.levels.find((level) => String(level) === params.get("level"));
  return { itemId: item.id, materialId: material.id, shelves, slot: offer.slot, shownLevel };
}
