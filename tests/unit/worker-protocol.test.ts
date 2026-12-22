import { describe, expect, it } from "vitest";
import { createCatalogSnapshot } from "@/workers/protocol";

describe("worker catalog protocol", () => {
  it("exposes the UI catalog without internal search state", () => {
    const catalog = createCatalogSnapshot();
    expect(catalog.gameVersion).toBe("26.4.1");
    expect(catalog.supportedGameVersions).toEqual(["26.2", "26.3", "26.4", "26.4.1"]);
    expect(catalog.items.length).toBeGreaterThan(20);
    expect(catalog.enchantments.find((item) => item.id === "lunge")).toEqual({
      id: "lunge",
      name: "Lunge",
      maxLevel: 3,
      supportedItemIds: ["spear"],
      incompatibleWith: [],
    });
    expect(catalog).not.toHaveProperty("searchStates");
  });

  it("can advertise the preserved legacy catalog and refuses an unknown version", () => {
    expect(createCatalogSnapshot("26.2").gameVersion).toBe("26.2");
    expect(() => createCatalogSnapshot("26.4.2" as "26.2")).toThrow("Unsupported");
  });
});
