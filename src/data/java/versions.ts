import type { JavaGameVersion } from "@/domain/enchanting/types";

export const DEFAULT_GAME_VERSION = "26.3" as const;
export const LEGACY_GAME_VERSION = "26.2" as const;
export const SUPPORTED_GAME_VERSIONS = ["26.2", "26.3"] as const satisfies readonly JavaGameVersion[];

export function isSupportedGameVersion(value: unknown): value is JavaGameVersion {
  return value === "26.2" || value === "26.3";
}
