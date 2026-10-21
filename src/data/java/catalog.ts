import * as legacyEnchantments from "./26.2/enchantments";
import * as legacyItems from "./26.2/items";
import { dataMetadata as legacyMetadata } from "./26.2/metadata";
import * as activeEnchantments from "./26.3/enchantments";
import * as activeItems from "./26.3/items";
import { dataMetadata as activeMetadata } from "./26.3/metadata";
import type { JavaGameVersion } from "@/domain/enchanting/types";
import { DEFAULT_GAME_VERSION, isSupportedGameVersion } from "./versions";

export {
  DEFAULT_GAME_VERSION,
  LEGACY_GAME_VERSION,
  SUPPORTED_GAME_VERSIONS,
  isSupportedGameVersion,
} from "./versions";
export {
  enchantments,
  enchantmentById,
  getEnchantmentDefinition,
  isEnchantmentApplicable,
  type EnchantmentDefinition,
} from "./26.3/enchantments";
export { items, itemById, getItemDefinition, type ItemDefinition } from "./26.3/items";
export { dataMetadata } from "./26.3/metadata";

const catalogs = {
  "26.2": { ...legacyEnchantments, ...legacyItems, dataMetadata: legacyMetadata },
  "26.3": { ...activeEnchantments, ...activeItems, dataMetadata: activeMetadata },
} as const;

// Both entries intentionally share the verified equivalent rules. Retain each
// version's provenance, and fail closed rather than substituting an unknown one.
export function getJavaCatalog(gameVersion: JavaGameVersion = DEFAULT_GAME_VERSION) {
  if (!isSupportedGameVersion(gameVersion)) {
    throw new Error("Unsupported Minecraft Java game version.");
  }
  return catalogs[gameVersion];
}
