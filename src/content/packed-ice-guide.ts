export const packedIceGuide = {
  pathname: "/minecraft-packed-ice-bricks",
  title: "Minecraft Packed Ice Bricks: Recipes & Silk Touch Guide",
  description:
    "Find Packed Ice Bricks recipes and stonecutter yields for Minecraft Java 26.4 and Bedrock 26.70, plus the Java Silk Touch gathering rules.",
  reviewedAt: "2026-12-09",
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

// The Java 26.4 client and the Bedrock 1.26.70.3 recipe data were checked independently.
export const packedIceRecipes = [
  { result: "Packed Ice Bricks", ingredients: "4 Packed Ice", pattern: "2 × 2 square", yield: 4, cutter: { label: "Bricks", raw: 1, brick: null } },
  { result: "Packed Ice Brick Slabs", ingredients: "3 Packed Ice Bricks", pattern: "One row of three", yield: 6, cutter: { label: "Slabs", raw: 2, brick: 2 } },
  { result: "Packed Ice Brick Stairs", ingredients: "6 Packed Ice Bricks", pattern: "Staircase of 1, 2, then 3", yield: 4, cutter: { label: "Stairs", raw: 1, brick: 1 } },
  { result: "Packed Ice Brick Walls", ingredients: "6 Packed Ice Bricks", pattern: "Two rows of three", yield: 6, cutter: { label: "Walls", raw: 1, brick: 1 } },
  { result: "Chiseled Packed Ice", ingredients: "2 Packed Ice Brick Slabs", pattern: "One above the other", yield: 1, cutter: { label: "Chiseled Packed Ice", raw: 1, brick: 1 } },
] as const;
