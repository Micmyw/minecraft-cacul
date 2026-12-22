export type PickChoice = "fortune" | "silk" | "either" | "plain";

type Goal = {
  item: string;
  choose: PickChoice;
  reason: string;
};

const tools = {
  any: "Any pickaxe",
  stone: "Stone, copper, iron, diamond or netherite",
  iron: "Iron, diamond or netherite",
  diamond: "Diamond or netherite",
};

type Drop = {
  block: string;
  color: string;
  tier: keyof typeof tools;
  fortune: string;
  goals: Goal[];
};

// Java 26.4.1 block loot tables, correct tool tags, ApplyBonusCount and furnace recipes.
// Ranges give inclusive bounds per block. Some rolls skip values inside those bounds.
function ore(block: string, color: string, tier: Drop["tier"], item: string, range = "1–4", reason?: string): Drop {
  return {
    block, color, tier, fortune: `${range} ${item.toLowerCase()}`,
    goals: [
      {
        item, choose: "fortune",
        reason: reason ?? "Mine the ore directly for a chance at extra drops. A single block can still give the minimum.",
      },
      {
        item: "Intact ore", choose: "silk",
        reason: "Take the block home. You can place it and mine it with Fortune III later.",
      },
    ],
  };
}

function ice(block: string, color: string): Drop {
  return {
    block, color, tier: "any", fortune: "No ice block",
    goals: [{ item: block, choose: "silk", reason: "Equip Silk Touch before breaking the ice. Without it, there’s no block to pick up." }],
  };
}

function rock(block: string, color: string, cobbled: string): Drop {
  return {
    block, color, tier: "any", fortune: `1 ${cobbled.toLowerCase()}`,
    goals: [
      { item: block, choose: "silk", reason: "Keep the smooth block for building and save the furnace fuel." },
      { item: cobbled, choose: "plain", reason: "A plain pickaxe works. Fortune gives the same single drop and Silk Touch keeps the original block." },
    ],
  };
}

function hardBlock(block: string, color: string): Drop {
  return {
    block, color, tier: "diamond", fortune: `1 ${block.toLowerCase()}`,
    goals: [{ item: block, choose: "either", reason: "Both picks drop one block. A plain diamond or netherite pickaxe also works." }],
  };
}

const netherGold = ore("Nether gold ore", "#ffca52", "any", "Gold nuggets", "2–24",
  "Fortune III averages 8.8 nuggets per ore. Choose it if you need nuggets right away.");
netherGold.goals.push({
  item: "Gold ingot", choose: "silk",
  reason: "Smelt the intact ore for one ingot, worth nine nuggets. Fortune III averages 8.8 nuggets per ore.",
});

export const drops: Drop[] = [
  ore("Diamond ore", "#67f9ee", "iron", "Diamonds", "1–4",
    "Fortune III averages 2.2 diamonds per ore. A single block still has a 40% chance to drop just one."),
  ore("Emerald ore", "#4aff9c", "iron", "Emeralds"),
  ore("Iron ore", "#ffc7a0", "stone", "Raw iron"),
  ore("Gold ore", "#ffd864", "iron", "Raw gold"),
  ore("Copper ore", "#f69760", "stone", "Raw copper", "2–20"),
  ore("Coal ore", "#151827", "any", "Coal"),
  ore("Lapis lazuli ore", "#4a91ff", "stone", "Lapis lazuli", "4–36"),
  ore("Redstone ore", "#ff504d", "iron", "Redstone dust", "4–8",
    "Each block starts with four or five dust. Fortune III adds between zero and three more."),
  ore("Nether quartz ore", "#ffebe0", "any", "Nether quartz"),
  netherGold,
  hardBlock("Ancient debris", "#a77a6b"),
  hardBlock("Obsidian", "#764aae"),
  rock("Stone", "#adb1c5", "Cobblestone"),
  rock("Deepslate", "#535568", "Cobbled deepslate"),
  ice("Ice", "#8ce4ff"),
  ice("Packed ice", "#79aeff"),
  ice("Blue ice", "#3b6be3"),
  {
    block: "Gravel", color: "#c0abb2", tier: "any", fortune: "1 flint",
    goals: [
      { item: "Flint", choose: "fortune", reason: "Fortune III guarantees flint from gravel. An enchanted shovel works faster." },
      { item: "Gravel", choose: "silk", reason: "Silk Touch guarantees the gravel block. A plain tool can drop flint instead." },
    ],
  },
  {
    block: "Glowstone", color: "#ffcc74", tier: "any", fortune: "2–4 glowstone dust",
    goals: [
      { item: "Glowstone", choose: "silk", reason: "Keep the whole block. Crafting one from dust takes four pieces." },
      { item: "Dust", choose: "fortune", reason: "Fortune III improves your chances of extra dust. The drop is capped at four." },
    ],
  },
  {
    block: "Amethyst cluster", color: "#cea0ff", tier: "any", fortune: "4, 8, 12 or 16 shards",
    goals: [
      { item: "Shards", choose: "fortune", reason: "Mine a fully grown cluster with a pickaxe to multiply the base drop of four shards." },
      { item: "Cluster", choose: "silk", reason: "Harvest the cluster for decoration. Leave the budding amethyst in place so it can grow more." },
    ],
  },
];

export function toolFor(drop: Drop) {
  return tools[drop.tier];
}
