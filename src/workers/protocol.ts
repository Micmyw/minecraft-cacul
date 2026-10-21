import { DEFAULT_GAME_VERSION, getJavaCatalog, SUPPORTED_GAME_VERSIONS } from "@/data/java/catalog";
import type { CatalogSnapshot, JavaGameVersion } from "@/domain/enchanting/types";

export type {
  CatalogEnchantment,
  CatalogItem,
  CatalogSnapshot,
  SolverWorkerEvent,
  SolverWorkerRequest,
} from "@/domain/enchanting/types";

export function createCatalogSnapshot(gameVersion: JavaGameVersion = DEFAULT_GAME_VERSION): CatalogSnapshot {
  const { enchantments, items } = getJavaCatalog(gameVersion);
  return {
    edition: "java",
    gameVersion,
    supportedGameVersions: [...SUPPORTED_GAME_VERSIONS],
    items: items.map(({ id, name }) => ({ id, name })),
    enchantments: enchantments.map(
      ({ id, name, maxLevel, supportedItemIds, incompatibleWith }) => ({
        id,
        name,
        maxLevel,
        supportedItemIds: [...supportedItemIds],
        incompatibleWith: [...incompatibleWith],
      }),
    ),
  };
}
