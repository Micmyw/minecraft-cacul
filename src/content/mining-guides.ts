import type { Metadata } from "next";
import { loadoutPresets, type LoadoutPresetId } from "@/content/loadout-presets";
import { absoluteUrl, secondaryPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const miningGuideReviewedAt = "2026-12-25";
const javaData = "Mojang, Minecraft Java Edition 26.4.1";

export const silkTouchGuide = {
  id: "silk_touch_vs_fortune",
  pathname: "/minecraft-silk-touch-vs-fortune",
  title: "Silk Touch vs Fortune in Minecraft – Which to Get First?",
  description: "Fortune III averages 2.2 diamonds per ore. Silk Touch keeps the block intact. You can’t combine them on one Survival pickaxe. Compare drops for 20 Minecraft blocks.",
  navLabel: "Silk Touch vs Fortune",
  reviewedAt: miningGuideReviewedAt,
  sources: [
    `${javaData}, block loot tables, tool tags and furnace recipes`,
    `${javaData}, ApplyBonusCount and enchantment exclusive sets`,
  ],
} as const;

export const pickaxeGuide = {
  id: "pickaxe_enchantments",
  pathname: "/minecraft-pickaxe-enchantments",
  title: "Best Minecraft Pickaxe Enchantments – Max Levels & Anvil Order",
  description: "A Minecraft pickaxe can hold 4 useful enchantments or 5 with Curse of Vanishing. Follow the 23-level Fortune or 21-level Silk Touch anvil order in Java.",
  navLabel: "Pickaxe Enchantments",
  reviewedAt: miningGuideReviewedAt,
  sources: [
    `${javaData}, enchantment definitions, item tags and exclusive sets`,
    "AnvilPilot, Least Total Levels solver with four separate max-level books",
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
  { id: "efficiency", detail: "Breaks suitable blocks faster. Tool material still matters." },
  { id: "unbreaking", detail: "Gives each use a chance to cost no durability." },
  { id: "mending", detail: "Repairs the held pickaxe with XP orbs you collect." },
  { id: "fortune", detail: "Can increase ore drops. Conflicts with Silk Touch." },
  { id: "silk_touch", detail: "Keeps blocks such as ice and ore intact. Conflicts with Fortune." },
  { id: "vanishing_curse", detail: "Destroys the tool on death under default Survival rules. Skip it." },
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
        citation: guide.sources,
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
