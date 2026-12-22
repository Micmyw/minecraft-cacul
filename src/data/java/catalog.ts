import * as legacyEnchantments from "./26.2/enchantments";
import * as legacyItems from "./26.2/items";
import { dataMetadata as legacyMetadata } from "./26.2/metadata";
import * as sharedEnchantments from "./26.3/enchantments";
import * as sharedItems from "./26.3/items";
import { dataMetadata as java263 } from "./26.3/metadata";
import { java264, java2641 } from "./26.4/metadata";
import { DEFAULT_GAME_VERSION, isSupportedGameVersion, type JavaGameVersion } from "./versions";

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

// The four verified releases have identical catalog facts. Each retains its
// own release metadata so stored plans keep their original ruleset.
const sharedRules = { ...sharedEnchantments, ...sharedItems };
type JavaCatalogs = {
  [Version in JavaGameVersion]: typeof sharedRules & { dataMetadata: { gameVersion: Version } };
};
const catalogs = {
  "26.2": { ...legacyEnchantments, ...legacyItems, dataMetadata: legacyMetadata },
  "26.3": { ...sharedRules, dataMetadata: java263 },
  "26.4": { ...sharedRules, dataMetadata: java264 },
  "26.4.1": { ...sharedRules, dataMetadata: java2641 },
} as const satisfies JavaCatalogs;

export const dataMetadata = catalogs[DEFAULT_GAME_VERSION].dataMetadata;

export function getJavaCatalog(gameVersion: JavaGameVersion = DEFAULT_GAME_VERSION) {
  if (!isSupportedGameVersion(gameVersion)) {
    throw new Error("Unsupported Minecraft Java game version.");
  }
  return catalogs[gameVersion];
}
