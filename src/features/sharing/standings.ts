import { DEFAULT_GAME_VERSION } from "@/data/java/versions";
import type { QuickPlanStateV1 } from "@/domain/enchanting/types";

export type Entry = { rank: number; alias: string; levels: number; mine: boolean };
export type Standings = { top: Entry[]; personal?: Entry; count: number; local?: boolean };

export async function digest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
}

// The presentation order of the books cannot split an otherwise identical puzzle.
export function boardKey(plan: QuickPlanStateV1) {
  const books = plan.enchantments.map(e => e.enchantmentId + e.level).sort();
  return digest([plan.gameVersion ?? DEFAULT_GAME_VERSION, plan.targetItemId, ...books].join("|"));
}
