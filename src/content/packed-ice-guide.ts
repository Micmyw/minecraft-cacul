export const packedIceGuide = {
  pathname: "/minecraft-packed-ice-bricks",
  title: "Minecraft Packed Ice Bricks: Recipes & Silk Touch Guide",
  description:
    "Learn Packed Ice Bricks recipes, stonecutter yields, and Java vs Bedrock preview availability. Load a Silk Touch pickaxe plan to prepare for gathering ice.",
  reviewedAt: "2026-10-21",
  releaseDate: "2026-10-20",
  javaVersion: "26.4 Snapshot 5",
  bedrockVersion: "26.70.21",
  sources: {
    java: "https://www.minecraft.net/en-us/article/minecraft-26-4-snapshot-5",
    bedrock: "https://www.minecraft.net/en-us/article/minecraft-preview-26-70-21",
    javaData:
      "https://piston-meta.mojang.com/v1/packages/2ee2d20f6e6a37aae39238fff3286ab879a99ce6/26.4-snapshot-5.json",
    ice: "https://www.minecraft.net/en-us/article/block-week-ice",
  },
} as const;

// Transcribed from the checksum-verified Mojang 26.4 Snapshot 5 client recipes.
// Evidence and version boundaries: docs/audits/2026-10-21-site-upgrade-review.md.
export const packedIceRecipes = [
  { result: "Packed Ice Bricks", ingredients: "4 Packed Ice", pattern: "2 × 2 square", yield: 4 },
  { result: "Packed Ice Brick Slabs", ingredients: "3 Packed Ice Bricks", pattern: "One row of three", yield: 6 },
  { result: "Packed Ice Brick Stairs", ingredients: "6 Packed Ice Bricks", pattern: "Staircase of 1, 2, then 3", yield: 4 },
  { result: "Packed Ice Brick Walls", ingredients: "6 Packed Ice Bricks", pattern: "Two rows of three", yield: 6 },
  { result: "Chiseled Packed Ice", ingredients: "2 Packed Ice Brick Slabs", pattern: "One above the other", yield: 1 },
] as const;
