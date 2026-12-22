import { describe, expect, it } from "vitest";
import { enchantments, getJavaCatalog } from "@/data/java/catalog";
import evidence from "../../docs/research/2026-10-21-java-26.3-support.json";
import deepFreeze from "../../docs/research/2026-12-22-java-26.4-support.json";

describe("official 26.3 catalog evidence", () => {
  it("matches all solver and reference facts extracted from the verified official client", () => {
    const facts = enchantments.map((entry) => ({
      id: entry.id,
      maxLevel: entry.maxLevel,
      anvilCost: entry.anvilCost,
      bookCost: entry.bookCost,
      weight: entry.weight,
      primaryItemsRef: entry.primaryItemsRef,
      exclusiveSet: [...entry.exclusiveSet].sort(),
      supportedItemIds: [...entry.supportedItemIds].sort(),
      incompatibleWith: [...entry.incompatibleWith].sort(),
      treasure: entry.treasure,
      curse: entry.curse,
      tradeable: entry.tradeable,
      inEnchantingTable: entry.inEnchantingTable,
    }));
    expect(facts).toEqual(evidence.versions["26.3"].catalogFacts);
    expect(facts).toEqual(evidence.versions["26.2"].catalogFacts);
  });

  it("retains version-specific provenance when using equivalent rules", () => {
    expect(getJavaCatalog("26.2").dataMetadata.gameVersion).toBe("26.2");
    expect(getJavaCatalog("26.3").dataMetadata).toMatchObject({
      gameVersion: "26.3",
      clientJarSha1: evidence.versions["26.3"].clientJarSha1,
      versionMetadataSha1: evidence.versions["26.3"].metadataSha1,
      dataPackVersion: evidence.versions["26.3"].dataPackVersion,
      verifiedAt: evidence.checkedOn,
    });
  });

  it("records a closed recursive item-tag graph including non-enchantable tags", () => {
    const tags = evidence.versions["26.3"].itemTags;
    expect(Object.keys(tags)).toHaveLength(32);
    expect(tags).toHaveProperty("minecraft:pickaxes");
    expect(tags).toHaveProperty("minecraft:spears");
    expect(tags).toHaveProperty("minecraft:skulls");
    for (const tag of Object.values(tags)) {
      for (const reference of tag.references) {
        expect(tags).toHaveProperty(reference.slice(1));
      }
    }
    expect(evidence.comparison).toMatchObject({
      itemTagsIdentical: true,
      relevantFieldsIdentical: true,
      catalogFactsIdentical: true,
      anvilJavapNormalizedSha256Identical: true,
    });
  });
});

describe("Java 26.4 release series", () => {
  it.each(["26.4", "26.4.1"] as const)("matches the reviewed %s client with its own metadata", (version) => {
    const current = getJavaCatalog(version);
    const record = deepFreeze.versions[version];
    const baseline = deepFreeze.versions["26.3"];
    expect(baseline.clientJarSha1).toBe(evidence.versions["26.3"].clientJarSha1);
    expect(record.sha256).toEqual(baseline.sha256);
    expect(record.matchesReviewedAnvil).toBe(true);
    expect(record.anvilClassSha256).toBe(deepFreeze.versions["26.4"].anvilClassSha256);
    expect(current.dataMetadata).toMatchObject({
      gameVersion: version,
      clientJarSha1: record.clientJarSha1,
      versionMetadataSha1: record.metadataSha1,
      dataPackVersion: record.dataPackVersion,
      verifiedAt: deepFreeze.checkedOn,
    });
    expect(current.enchantments).toEqual(getJavaCatalog("26.3").enchantments);
    expect(current.items).toEqual(getJavaCatalog("26.3").items);
  });
});
