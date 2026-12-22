import type { TableRow } from "./index";
import { tableCandidates, type Candidate } from "./rules";

type Group = {
  entries: Candidate[];
  capacity: number;
  weight: number;
  blockedBy: number;
  stride: number;
};

// Books can roll all 36 non-treasure enchantments. Avoid enumerating their
// permutations by merging choices with identical future effects. Independent
// equal-weight entries form a pool. Mutually exclusive alternatives with the
// same exclusion set form one weighted draw, even if their weights differ.
function choiceGroups(candidates: Candidate[]): Group[] {
  const choices = new Map<string, Candidate[]>();
  const ids = new Set(candidates.map(entry => entry.id));
  for (const candidate of candidates) {
    const conflicts = candidate.incompatibleWith.filter(id => ids.has(id));
    const key = conflicts.length
      ? [candidate.id, ...conflicts].sort().join(",")
      : String(candidate.weight);
    const list = choices.get(key) ?? [];
    list.push(candidate);
    choices.set(key, list);
  }
  const groups: Group[] = [];
  let stride = 1;
  for (const [key, entries] of choices) {
    const capacity = key.includes(",") ? 1 : entries.length;
    const weight = entries.reduce((sum, entry) => sum + entry.weight, 0);
    groups.push({ entries, capacity, weight, blockedBy: 0, stride });
    stride *= capacity + 1;
  }
  // Preserve asymmetric-looking groups, e.g. Loyalty and Channeling can
  // coexist but either one rules out Riptide. Catalog conflicts are symmetric.
  for (const group of groups) {
    for (const [i, other] of groups.entries()) {
      if (group.entries[0].incompatibleWith.includes(other.entries[0].id)) group.blockedBy |= 1 << i;
    }
  }
  return groups;
}

type Draw = {
  count: number;
  exhausted: boolean;
  probability: number;
  selected: Float64Array;
};

// Power affects when to stop, but never the relative weights of a draw.
// Track outcomes assuming we always continue when possible. This lets
// several power levels share the same expensive book calculation.
function enumerateDraws(groups: Group[]): Draw[] {
  const stateCount = groups.reduce((size, group) => size * (group.capacity + 1), 1);
  const mass = new Float64Array(stateCount);
  const selected = new Uint8Array(groups.length);
  const available = new Uint16Array(groups.length);
  const draws = new Map<number, Draw>();

  // Each state encodes the number drawn from every group as mixed-radix
  // digits. All successors have larger indices, so a single forward pass
  // merges paths reaching the same set in different orders.
  mass[0] = 1;
  for (let state = 0; state < stateCount; state++) {
    const probability = mass[state];
    if (probability === 0) continue;
    let mask = 0;
    let count = 0;
    for (let i = 0; i < groups.length; i++) {
      const { stride, capacity } = groups[i];
      selected[i] = Math.floor(state / stride) % (capacity + 1);
      count += selected[i];
      if (selected[i]) mask |= 1 << i;
    }
    let total = 0;
    for (let i = 0; i < groups.length; i++) {
      const { weight, capacity, blockedBy } = groups[i];
      available[i] = (mask & blockedBy) ? 0 : (capacity - selected[i]) * weight / capacity;
      total += available[i];
    }
    if (count > 0) {
      const key = count * 2 + Number(total === 0);
      let draw = draws.get(key);
      if (!draw) {
        draw = { count, exhausted: total === 0, probability: 0, selected: new Float64Array(groups.length) };
        draws.set(key, draw);
      }
      draw.probability += probability;
      for (let i = 0; i < groups.length; i++) draw.selected[i] += probability * selected[i];
    }
    for (let i = 0; i < groups.length; i++) {
      if (available[i]) mass[state + groups[i].stride] += probability * available[i] / total;
    }
  }
  return Array.from(draws.values());
}

export type Selection = { rows: TableRow[]; counts: number[] };

const bookDraws = new Map<string, Draw[]>();

export function selectAtPower(itemId: string, power: number): Selection {
  const candidates = tableCandidates(itemId, power);
  if (!candidates.length) return { counts: [1], rows: [] };
  const groups = choiceGroups(candidates);
  const key = candidates.map(candidate => candidate.id).join(",");
  const draws = bookDraws.get(key) ?? enumerateDraws(groups);
  if (itemId === "book") bookDraws.set(key, draws);

  const obtained = new Float64Array(groups.length);
  const hints = new Float64Array(groups.length);
  const counts: number[] = [0];
  // After the first draw Java tests nextInt(50) <= power. Each extra draw
  // halves power for the next test. Exhausted pools stop unconditionally.
  const reach = [0, 1];
  for (const { count, exhausted, probability, selected } of draws) {
    while (reach.length <= count + 1) {
      reach.push(reach[reach.length - 1] * Math.min(1, (power + 1) / 50));
      power = Math.floor(power / 2);
    }
    const stop = exhausted ? reach[count] : reach[count] - reach[count + 1];
    const kept = itemId === "book" && count > 1 ? count - 1 : count;
    while (counts.length <= kept) counts.push(0);
    counts[kept] += stop * probability;
    // A multi-enchantment book drops one uniform random choice. A uniform
    // hint from the remainder still has probability 1 / original count.
    for (let i = 0; i < groups.length; i++) {
      hints[i] += stop * selected[i] / count;
      obtained[i] += stop * selected[i] * kept / count;
    }
  }

  const rows = groups.flatMap((group, i) => group.entries.map(({ id, name, level, weight }) => ({
    id, name, level, obtain: obtained[i] * weight / group.weight, hint: hints[i] * weight / group.weight,
  })));
  return { counts, rows };
}
