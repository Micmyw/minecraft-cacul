export const packedIceGuide = {
  pathname: "/minecraft-packed-ice-bricks",
  title: "Minecraft Packed Ice Bricks Recipe & Ice Calculator",
  description:
    "Craft 4 Packed Ice Bricks from 4 Packed Ice. Calculate how many stacks of regular Ice or Packed Ice you need for bricks, stairs, slabs and walls.",
  reviewedAt: "2026-12-25",
  releaseDate: "2026-12-08",
  javaVersion: "26.4",
  bedrockVersion: "26.70",
  sources: {
    java: "https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4",
    bedrock: "https://feedback.minecraft.net/hc/en-us/articles/50315932701837-Minecraft-Bedrock-Edition-26-70-Changelog",
    javaData:
      "https://piston-meta.mojang.com/v1/packages/f28593f100192e4ff35c66734d29aad86fc7afd8/26.4.json",
    bedrockData:
      "https://github.com/Mojang/bedrock-samples/tree/8f675ac1018d3c170a8cc1027421275c7867ad2b/behavior_pack/recipes",
    ice: "https://www.minecraft.net/en-us/article/block-week-ice",
  },
} as const;

// Slot numbers are zero-based in reading order. The same pattern drives the
// diagrams and the material counts, including intermediate crafting batches.
export const regularIceSlots = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

export const packedIceRecipes = [
  {
    id: "bricks", result: "Packed Ice Bricks", input: "ice", slots: [0, 1, 3, 4],
    pattern: "2 × 2 square", yield: 4, cutter: { label: "Bricks", raw: 1, brick: null },
  },
  {
    id: "slabs", result: "Packed Ice Brick Slabs", input: "bricks", slots: [6, 7, 8],
    pattern: "One row of three", yield: 6, cutter: { label: "Slabs", raw: 2, brick: 2 },
  },
  {
    id: "stairs", result: "Packed Ice Brick Stairs", input: "bricks", slots: [0, 3, 4, 6, 7, 8],
    pattern: "Staircase of 1, 2, then 3", yield: 4, cutter: { label: "Stairs", raw: 1, brick: 1 },
  },
  {
    id: "walls", result: "Packed Ice Brick Walls", input: "bricks", slots: [3, 4, 5, 6, 7, 8],
    pattern: "Two rows of three", yield: 6, cutter: { label: "Walls", raw: 1, brick: 1 },
  },
  {
    id: "chiseled", result: "Chiseled Packed Ice", input: "slabs", slots: [1, 4],
    pattern: "One above the other", yield: 1, cutter: { label: "Chiseled Packed Ice", raw: 1, brick: 1 },
  },
] as const;

export type IceRecipe = typeof packedIceRecipes[number];
export type IceProduct = IceRecipe["id"];
export const iceIngredients = {
  ice: "Packed Ice", bricks: "Packed Ice Bricks", slabs: "Packed Ice Brick Slabs",
} as const;
