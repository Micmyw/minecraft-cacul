import { enchantments } from "@/data/java/catalog";
import { canEnchantAtTable } from "./items";

// Java 26.4.1 data/minecraft/enchantment. Values are min_cost base and
// per_level_above_first, followed by max_cost's corresponding pair.
const costs: Readonly<Record<string, readonly [number, number, number, number]>> = {
  aqua_affinity: [1, 0, 41, 0],
  bane_of_arthropods: [5, 8, 25, 8],
  blast_protection: [5, 8, 13, 8],
  breach: [15, 9, 65, 9],
  channeling: [25, 0, 50, 0],
  density: [5, 8, 25, 8],
  depth_strider: [10, 10, 25, 10],
  efficiency: [1, 10, 51, 10],
  feather_falling: [5, 6, 11, 6],
  fire_aspect: [10, 20, 60, 20],
  fire_protection: [10, 8, 18, 8],
  flame: [20, 0, 50, 0],
  fortune: [15, 9, 65, 9],
  impaling: [1, 8, 21, 8],
  infinity: [20, 0, 50, 0],
  knockback: [5, 20, 55, 20],
  looting: [15, 9, 65, 9],
  loyalty: [12, 7, 50, 0],
  luck_of_the_sea: [15, 9, 65, 9],
  lunge: [5, 8, 25, 8],
  lure: [15, 9, 65, 9],
  multishot: [20, 0, 50, 0],
  piercing: [1, 10, 50, 0],
  power: [1, 10, 16, 10],
  projectile_protection: [3, 6, 9, 6],
  protection: [1, 11, 12, 11],
  punch: [12, 20, 37, 20],
  quick_charge: [12, 20, 50, 0],
  respiration: [10, 10, 40, 10],
  riptide: [17, 7, 50, 0],
  sharpness: [1, 11, 21, 11],
  silk_touch: [15, 0, 65, 0],
  smite: [5, 8, 25, 8],
  sweeping_edge: [5, 9, 20, 9],
  thorns: [10, 20, 60, 20],
  unbreaking: [5, 8, 55, 8],
};

export type Candidate = {
  id: string;
  name: string;
  level: number;
  weight: number;
  incompatibleWith: readonly string[];
};

export function tableCandidates(itemId: string, power: number): Candidate[] {
  const candidates: Candidate[] = [];
  for (const { id, name, weight, maxLevel, incompatibleWith } of enchantments) {
    if (!canEnchantAtTable(itemId, id)) continue;
    const [min, minStep, max, maxStep] = costs[id];
    // Multiple windows can overlap. Only the highest matching level participates.
    for (let level = maxLevel; level >= 1; level--) {
      if (power < min + minStep * (level - 1) || power > max + maxStep * (level - 1)) continue;
      candidates.push({ id, name, level, weight, incompatibleWith });
      break;
    }
  }
  return candidates;
}

// CDF of U + V − 1, taking the game's two independent float rolls as
// continuous uniforms. This is an odds model, not an exact seed prediction.
function spread(x: number): number {
  if (x <= -1) return 0;
  if (x >= 1) return 1;
  return x < 0 ? (1 + x) ** 2 / 2 : 1 - (1 - x) ** 2 / 2;
}

export function powerDistribution(levels: Map<number, number>, enchantability: number): Map<number, number> {
  const width = Math.floor(enchantability / 4) + 1;
  const total = Array.from(levels.values()).reduce((sum, weight) => sum + weight, 0);
  const distribution = new Map<number, number>();
  for (const [level, weight] of levels) {
    if (level === 0) {
      distribution.set(0, weight / total);
      continue;
    }
    // Two integer draws in [0, width), then a triangular ±15% adjustment.
    for (let bonus = 0; bonus <= 2 * (width - 1); bonus++) {
      const ways = width - Math.abs(bonus - (width - 1));
      const mass = weight * ways / (total * width ** 2);
      const base = level + 1 + bonus;
      const radius = 0.15 * base;
      for (let power = Math.round(base - radius); power <= Math.round(base + radius); power++) {
        const chance = spread((power + 0.5 - base) / radius) - spread((power - 0.5 - base) / radius);
        if (chance > 0) distribution.set(power, (distribution.get(power) ?? 0) + mass * chance);
      }
    }
  }
  return distribution;
}
