import { dataMetadata as previous } from "../26.3/metadata";

function release<const Version extends "26.4" | "26.4.1">(
  gameVersion: Version,
  versionMetadataSha1: string,
  clientJarSha1: string,
) {
  return {
    edition: "java",
    gameVersion,
    verifiedAt: "2026-12-22",
    dataPackVersion: "129.0",
    manifestUrl: previous.manifestUrl,
    versionMetadataUrl: `https://piston-meta.mojang.com/v1/packages/${versionMetadataSha1}/${gameVersion}.json`,
    versionMetadataSha1,
    clientJarUrl: `https://piston-data.mojang.com/v1/objects/${clientJarSha1}/client.jar`,
    clientJarSha1,
    upstreamCommit: previous.upstreamCommit,
    equivalentCatalogVersion: previous.gameVersion,
    evidencePath: "docs/research/2026-12-22-java-26.4-support.json",
    sources: [
      "iamcal/enchant-order algorithm reference",
      `Mojang Java ${gameVersion} client data pack and recursive item/enchantment tags`,
      "Mojang AnvilMenu comparison against Java 26.3 with reviewed slot and clamp changes",
    ],
  } as const;
}

export const java264 = release(
  "26.4",
  "939140a66838424aa7b3e2e2457bdfba2577f29c",
  "4c2bf9e253762186ec9d85a4583ace96caa2a82e",
);
export const java2641 = release(
  "26.4.1",
  "2e78ccd27d8b41f8450ba452a9d47689ee544578",
  "c51ee711a01fe08367403248f57ab6be85b372ac",
);
