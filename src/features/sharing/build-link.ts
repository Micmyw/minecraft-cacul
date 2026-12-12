import { DEFAULT_GAME_VERSION, isSupportedGameVersion } from "@/data/java/versions";
import {
  MAX_SACRIFICES,
  type CatalogSnapshot,
  type EnchantmentLevel,
  type Ingredient,
  type PlanStateV1,
} from "@/domain/enchanting/types";
import { parsePlanStateObject } from "@/lib/share-state";
import { createCatalogSnapshot } from "@/workers/protocol";

// Catalog IDs are stable across releases and contain only lowercase letters and
// underscores. A count at the end detects links cut short by a messaging app.
const prefix = "#build=v1-";
const maxLength = 1_800;

function enchantmentToken({ enchantmentId, level }: EnchantmentLevel) {
  return enchantmentId + level;
}

function inventoryTokens(ingredients: Ingredient[]) {
  // The solver breaks cost ties by comparing IDs. Keep their relative order
  // without ever including the original (possibly user-provided) strings.
  const sortedIds = ingredients.map((item) => item.id).sort();
  return ingredients.map(({ id, priorWork, enchantments }) =>
    [sortedIds.indexOf(id) + "_" + priorWork, ...enchantments.map(enchantmentToken)].join("."),
  );
}

export function encodeBuild(state: PlanStateV1): string {
  const version = state.gameVersion ?? DEFAULT_GAME_VERSION;
  const checked = parsePlanStateObject({ ...state, gameVersion: version }, true, createCatalogSnapshot());
  if (!checked.ok) throw new Error("Check the build before sharing it.");

  const quick = state.plannerMode === "quick";
  const mode = (quick ? "q" : "i") + (state.optimizeMode === "least-total-levels" ? "l" : "p");
  const item = quick ? state.targetItemId : state.target.itemId;
  const materials = quick
    ? state.enchantments.map(enchantmentToken)
    : inventoryTokens([state.target, ...state.sacrifices]);
  const hash = prefix + [version, mode, item, ...materials, "n" + materials.length].join("-");
  if (hash.length > maxLength) {
    throw new Error("This build is too long for a post. Use Copy Share Link instead.");
  }
  return hash;
}

function parseEnchantments(tokens: string[]): EnchantmentLevel[] | null {
  const enchantments = [];
  for (const token of tokens) {
    const match = /^([a-z_]+)([1-9])$/u.exec(token);
    if (!match) return null;
    enchantments.push({ enchantmentId: match[1], level: Number(match[2]) });
  }
  return enchantments;
}

function parseInventory(materials: string[], item: string): Ingredient[] | null {
  const ingredients: Ingredient[] = [];
  for (const material of materials) {
    const [work, ...tokens] = material.split(".");
    const match = /^(0|[1-9]\d?)_(0|[1-9]\d?)$/u.exec(work);
    if (!match || Number(match[1]) >= materials.length) return null;
    const enchantments = parseEnchantments(tokens);
    if (!enchantments) return null;
    ingredients.push({
      id: "s" + match[1].padStart(2, "0"),
      kind: ingredients.length ? "book" : "target",
      itemId: ingredients.length ? null : item,
      priorWork: Number(match[2]),
      enchantments,
    });
  }
  return ingredients;
}

export function decodeBuild(hash: string, catalog: CatalogSnapshot): PlanStateV1 | null {
  if (hash.length > maxLength || !hash.startsWith(prefix)) return null;
  const [gameVersion, mode, item, ...materials] = hash.slice(prefix.length).split("-");
  const count = materials.pop();
  if (!isSupportedGameVersion(gameVersion) || !/^[qi][lp]$/u.test(mode) || !item ||
      count !== "n" + materials.length || materials.length > MAX_SACRIFICES + 1) return null;

  const base = {
    schemaVersion: 1,
    gameVersion,
    optimizeMode: mode[1] === "l" ? "least-total-levels" : "preserve-future-work",
  };
  const inventory = mode[0] === "i" ? parseInventory(materials, item) : null;
  const decoded = parsePlanStateObject(
    mode[0] === "q"
      ? { ...base, plannerMode: "quick", targetItemId: item, enchantments: parseEnchantments(materials) }
      : { ...base, plannerMode: "inventory", target: inventory?.[0], sacrifices: inventory?.slice(1) },
    true,
    catalog,
  );
  return decoded.ok ? decoded.state : null;
}
