import { getEnchantmentDefinition, getItemDefinition } from "@/data/java/catalog";

export type TableMaterial = Readonly<{ id: string; name: string; enchantability: number }>;
export type TableItem = Readonly<{ id: string; name: string; materials: readonly TableMaterial[] }>;

// Java 26.4.1 ToolMaterial, ArmorMaterials and Items. Having a durability tag
// or accepting an enchanted book does not imply an ENCHANTABLE component.
function materials(values: Record<string, number>): TableMaterial[] {
  return Object.entries(values).map(([id, enchantability]) => ({
    id,
    name: id[0].toUpperCase() + id.slice(1),
    enchantability,
  }));
}

const tools = materials({ wood: 15, stone: 5, copper: 13, iron: 14, gold: 22, diamond: 10, netherite: 15 });
const armor = materials({ leather: 15, copper: 8, chainmail: 12, iron: 9, gold: 25, diamond: 10, netherite: 15 });

function gear(id: string, choices: readonly TableMaterial[] | number): TableItem {
  const name = getItemDefinition(id)?.name;
  if (!name) throw new Error(`Unknown enchanting table item: ${id}`);
  return { id, name, materials: typeof choices === "number" ? materials({ default: choices }) : choices };
}

export const TABLE_ITEMS: readonly TableItem[] = [
  gear("pickaxe", tools), gear("sword", tools), { id: "book", name: "Book", materials: materials({ default: 1 }) },
  gear("axe", tools), gear("shovel", tools), gear("hoe", tools), gear("spear", tools),
  gear("bow", 1), gear("crossbow", 1), gear("trident", 1), gear("mace", 15),
  gear("helmet", armor), gear("chestplate", armor), gear("leggings", armor), gear("boots", armor),
  gear("turtle_helmet", 9), gear("fishing_rod", 1),
];

const tableItemIds = new Set(TABLE_ITEMS.map(({ id }) => id));

/** Source eligibility for fresh items. Costs and levels are evaluated per roll separately. */
export function canEnchantAtTable(itemId: string, enchantmentId: string): boolean {
  const definition = getEnchantmentDefinition(enchantmentId);
  if (!definition?.inEnchantingTable || !tableItemIds.has(itemId)) return false;
  if (itemId === "book") return true;
  if (!definition.supportedItemIds.includes(itemId)) return false;
  switch (definition.primaryItemsRef) {
    case null: return true;
    case "#minecraft:enchantable/melee_weapon": return itemId === "sword" || itemId === "spear";
    case "#minecraft:enchantable/chest_armor": return itemId === "chestplate";
    default: return false;
  }
}
