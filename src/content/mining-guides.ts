import type { Metadata } from "next";
import { loadoutPresets, type LoadoutPresetId } from "@/content/loadout-presets";
import { absoluteUrl, secondaryPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const miningGuideReviewedAt = "2026-10-21";

export const miningGuideSources = {
  release: "https://www.minecraft.net/en-us/article/minecraft-java-edition-26-3",
  javaData: "https://piston-meta.mojang.com/v1/packages/61fff1316bd50312624a858bbb5eb18fa45208ed/26.3.json",
  javaClient: "https://piston-data.mojang.com/v1/objects/e877b6a07acd633fb3bb475002175cec036e7b87/client.jar",
  diamond: "https://www.minecraft.net/en-us/article/block-week-diamond-ore",
  ice: "https://www.minecraft.net/en-us/article/block-week-ice",
  anvil: "https://www.minecraft.net/en-us/article/taking-inventory--anvil",
} as const;

export const silkTouchGuide = {
  id: "silk_touch_vs_fortune",
  pathname: "/minecraft-silk-touch-vs-fortune",
  title: "Silk Touch vs Fortune in Minecraft: Which Pickaxe to Use?",
  description: "Choose Silk Touch or Fortune for ores, stone, and ice. Compare Java drops, understand their conflict, and load two practical pickaxe enchantment plans.",
  navLabel: "Silk Touch vs Fortune",
  reviewedAt: miningGuideReviewedAt,
  sources: [
    { label: "Mojang: Java Edition 26.3 release notes", href: miningGuideSources.release },
    { label: "Mojang: official Java 26.3 download metadata", href: miningGuideSources.javaData },
    { label: "Mojang: Diamond Ore and Fortune", href: miningGuideSources.diamond },
    { label: "Mojang: Ice and Silk Touch", href: miningGuideSources.ice },
  ],
} as const;

export const pickaxeGuide = {
  id: "pickaxe_enchantments",
  pathname: "/minecraft-pickaxe-enchantments",
  title: "Best Minecraft Pickaxe Enchantments & Anvil Order",
  description: "Build a Fortune III or Silk Touch pickaxe with Efficiency V, Unbreaking III, and Mending. Check Java anvil costs and a worked order using fresh books.",
  navLabel: "Pickaxe Enchantments",
  reviewedAt: miningGuideReviewedAt,
  sources: [
    { label: "Mojang: Java Edition 26.3 release notes", href: miningGuideSources.release },
    { label: "Mojang: official Java 26.3 download metadata", href: miningGuideSources.javaData },
    { label: "Mojang: Anvils and enchanted books", href: miningGuideSources.anvil },
  ],
} as const;

export const miningGuides = [silkTouchGuide, pickaxeGuide] as const;
export type MiningGuide = (typeof miningGuides)[number];
export type MiningGuideSource = MiningGuide["id"];

export const miningGuidePresets = (["fortune_pickaxe", "silk_touch_pickaxe"] as const).map((id) => {
  const preset = loadoutPresets.find((candidate) => candidate.id === id);
  if (!preset) throw new Error(`The mining guides require the ${id} preset.`);
  return preset;
});

export const pickaxeEnchantmentNotes = [
  { id: "efficiency", role: "Mining speed", detail: "Speeds up blocks the pickaxe is suited to mine; it does not change the required tool tier or the drops." },
  { id: "unbreaking", role: "Durability", detail: "Reduces how often using the tool consumes durability. It helps the pickaxe last longer, but does not make it unbreakable." },
  { id: "mending", role: "Repair", detail: "Uses collected experience orbs to repair the held pickaxe. It works alongside Unbreaking and still needs a source of experience." },
  { id: "fortune", role: "Resource drops", detail: "Increases eligible block drops. Use it for resources; it conflicts with Silk Touch." },
  { id: "silk_touch", role: "Block collection", detail: "Preserves supported blocks instead of their usual drops. Choose it instead of Fortune." },
] as const;

export const miningDropComparison = [
  { block: "Diamond, coal, and emerald ores", silk: "The ore block", fortune: "The resource item, with a chance of additional drops", use: "Fortune for resources; Silk Touch to keep or relocate ore" },
  { block: "Iron, gold, and copper ores", silk: "The ore block", fortune: "Raw metal, with Fortune applied to the raw drops", use: "Fortune before smelting raw metal; Silk Touch for the ore block" },
  { block: "Lapis lazuli, redstone, and nether quartz ores", silk: "The ore block", fortune: "Lapis, redstone dust, or quartz; the loot table controls the increase", use: "Fortune for the material; Silk Touch for the ore block" },
  { block: "Stone / Deepslate", silk: "Stone / Deepslate", fortune: "Cobblestone / Cobbled Deepslate, with no extra quantity", use: "Silk Touch for the original block; either appropriate pickaxe for cobbled blocks" },
  { block: "Ice, Packed Ice, and Blue Ice", silk: "The ice block", fortune: "No ice block drop", use: "Silk Touch for collecting these blocks" },
  { block: "Ancient Debris", silk: "One Ancient Debris", fortune: "One Ancient Debris; Fortune does not multiply it", use: "Either enchantment, with a diamond or netherite pickaxe" },
] as const;

type FreshPickaxeStep = Readonly<{
  left: string;
  right: string;
  result: string;
  cost: number;
  resultPriorWork: number;
}>;

type FreshPickaxeExample = Readonly<{
  presetId: Extract<LoadoutPresetId, "fortune_pickaxe" | "silk_touch_pickaxe">;
  totalLevels: number;
  highestStepCost: number;
  finalPriorWork: number;
  steps: readonly FreshPickaxeStep[];
}>;

// Reproduced by tests/integration/mining-guides.test.tsx with the real solver.
// Inputs: an unenchanted pickaxe and four separate max-level books, all prior work 0.
export const freshPickaxeExamples = [
  {
    presetId: "fortune_pickaxe",
    totalLevels: 23,
    highestStepCost: 8,
    finalPriorWork: 3,
    steps: [
      { left: "Fresh pickaxe", right: "Fortune III book", result: "Pickaxe with Fortune III", cost: 6, resultPriorWork: 1 },
      { left: "Unbreaking III book", right: "Mending I book", result: "Unbreaking III + Mending I book", cost: 2, resultPriorWork: 1 },
      { left: "Pickaxe from step 1", right: "Combined book from step 2", result: "Pickaxe with Fortune III, Unbreaking III, and Mending I", cost: 7, resultPriorWork: 2 },
      { left: "Pickaxe from step 3", right: "Efficiency V book", result: "Completed Fortune pickaxe", cost: 8, resultPriorWork: 3 },
    ],
  },
  {
    presetId: "silk_touch_pickaxe",
    totalLevels: 21,
    highestStepCost: 7,
    finalPriorWork: 3,
    steps: [
      { left: "Fresh pickaxe", right: "Efficiency V book", result: "Pickaxe with Efficiency V", cost: 5, resultPriorWork: 1 },
      { left: "Unbreaking III book", right: "Mending I book", result: "Unbreaking III + Mending I book", cost: 2, resultPriorWork: 1 },
      { left: "Pickaxe from step 1", right: "Combined book from step 2", result: "Pickaxe with Efficiency V, Unbreaking III, and Mending I", cost: 7, resultPriorWork: 2 },
      { left: "Pickaxe from step 3", right: "Silk Touch I book", result: "Completed Silk Touch pickaxe", cost: 7, resultPriorWork: 3 },
    ],
  },
] as const satisfies readonly FreshPickaxeExample[];

export function miningGuideMetadata(guide: MiningGuide): Metadata {
  const image = { url: `${guide.pathname}/opengraph-image`, width: 1200, height: 630, alt: guide.title };
  return {
    ...secondaryPageMetadata(guide.title, guide.description, guide.pathname, true),
    title: { absolute: guide.title },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url: guide.pathname,
      siteName: siteConfig.name,
      modifiedTime: guide.reviewedAt,
      images: [image],
    },
    twitter: { card: "summary_large_image", title: guide.title, description: guide.description, images: [image] },
  };
}

export function miningGuideStructuredData(guide: MiningGuide) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${absoluteUrl(guide.pathname)}#article`,
        headline: guide.title,
        description: guide.description,
        dateModified: guide.reviewedAt,
        mainEntityOfPage: absoluteUrl(guide.pathname),
        image: absoluteUrl(`${guide.pathname}/opengraph-image`),
        author: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
        citation: guide.sources.map(({ href }) => href),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
          { "@type": "ListItem", position: 2, name: guide.navLabel, item: absoluteUrl(guide.pathname) },
        ],
      },
    ],
  };
}
