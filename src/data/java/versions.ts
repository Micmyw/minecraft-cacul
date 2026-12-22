export const SUPPORTED_GAME_VERSIONS = ["26.2", "26.3", "26.4", "26.4.1"] as const;
export type JavaGameVersion = typeof SUPPORTED_GAME_VERSIONS[number];
export const DEFAULT_GAME_VERSION = "26.4.1" as const satisfies JavaGameVersion;
export const LEGACY_GAME_VERSION = "26.2" as const;

export function isSupportedGameVersion(value: unknown): value is JavaGameVersion {
  return SUPPORTED_GAME_VERSIONS.some((version) => version === value);
}
