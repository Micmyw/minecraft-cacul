// @vitest-environment node

import { describe, expect, it } from "vitest";
import { DEFAULT_GAME_VERSION } from "@/data/java/versions";
import { getExamplePlan } from "@/features/planner/example-plans";
import { boardKey } from "@/features/sharing/standings";
import { retention, updateBoard, type State } from "@/lib/score-state";

const now = Date.UTC(2026, 11, 22);
const player = (index: number) => index.toString(16).padStart(6, "0").padEnd(64, "a");

function submit(rows: State, index: number, levels: number, posted = now) {
  return updateBoard(rows, { action: "submit", player: player(index), levels }, posted);
}

describe("anvil challenge standings", () => {
  it("keeps each player's cheapest run, without refreshing ties or worse attempts", () => {
    const first = submit([], 1, 27);
    const second = submit(first.rows, 2, 25, now + 1);
    expect(second.board.top.map((row) => row.levels)).toEqual([25, 27]);
    expect(submit(second.rows, 1, 27, now + 2).rows).toEqual(second.rows);
    expect(submit(second.rows, 1, 29, now + 3).rows).toEqual(second.rows);

    const improved = submit(second.rows, 1, 23, now + 4);
    expect(improved.rows).toEqual([
      { player: player(1), levels: 23, posted: now + 4 },
      { player: player(2), levels: 25, posted: now + 1 },
    ]);
    expect(improved.board.personal).toMatchObject({ levels: 23, rank: 1, mine: true });
    expect(second.rows.map((row) => row.levels)).toEqual([25, 27]);
  });

  it("shares ranks for equal totals, orders ties by posting time and skips occupied ranks", () => {
    const first = submit([], 1, 24);
    const second = submit(first.rows, 2, 23, now + 1);
    const tied = submit(second.rows, 3, 23, now + 2);
    expect(tied.board.top.map((entry) => [entry.rank, entry.mine])).toEqual([
      [1, false], [1, true], [3, false],
    ]);
    expect(tied.board.top[0].alias).toBe(second.board.personal?.alias);
    const removed = updateBoard(tied.rows, { action: "remove", player: player(2) }, now + 3);
    expect(removed.board.personal).toBeUndefined();
    expect(removed.rows.map((row) => row.player)).toEqual([player(3), player(1)]);
    expect(removed.board.top.map((entry) => entry.rank)).toEqual([1, 2]);
    expect(updateBoard(removed.rows, { action: "remove", player: player(2) }, now + 4))
      .toEqual(removed);
  });

  it("expires a run exactly at 90 days even on reads and accepts fresh scores after expiry", () => {
    expect(retention).toBe(90 * 24 * 60 * 60 * 1000);
    const saved = submit([], 1, 23);
    const read = { action: "read", player: player(1) } as const;
    expect(updateBoard(saved.rows, read, now + retention - 1).board).toEqual(saved.board);
    expect(updateBoard(saved.rows, read, now + retention)).toEqual({
      rows: [], board: { count: 0, top: [] },
    });
    const renewed = submit(saved.rows, 1, 27, now + retention);
    expect(renewed.rows).toEqual([{ player: player(1), levels: 27, posted: now + retention }]);
  });

  it("limits storage to 100 people, showing ten rows and the viewer's own place", () => {
    let rows: State = [];
    for (let i = 0; i < 100; i++) rows = submit(rows, i, 20 + i, now + i).rows;
    const last = submit(rows, 100, 121, now + 100);
    expect(last.rows).toEqual(rows);
    expect(last.board.personal).toBeUndefined();
    const winner = submit(rows, 101, 19, now + 101);
    expect(winner.rows).toHaveLength(100);
    expect(winner.rows.some((row) => row.player === player(99))).toBe(false);

    const viewer = updateBoard(winner.rows, { action: "read", player: player(9) }, now + 102);
    expect(viewer.board.count).toBe(100);
    expect(viewer.board.top).toHaveLength(10);
    expect(viewer.board.top.every((entry) => !entry.mine)).toBe(true);
    expect(viewer.board.personal).toMatchObject({ rank: 11, levels: 29, mine: true });
  });

  it("only returns public score fields and a consistent alias, never the stored ID or timestamp", () => {
    const { board, rows } = submit([], 42, 23);
    const publicBoard = updateBoard(rows, { action: "read", player: player(1) }, now + 1).board;
    const alias = board.personal?.alias;
    expect(alias).toMatch(/^[A-Za-z]+ [A-Za-z]+ · [0-9A-F]{4}$/);
    expect(publicBoard).toEqual({ count: 1, top: [{ alias, rank: 1, mine: false, levels: 23 }] });
    expect(board.personal).toEqual({ alias, rank: 1, mine: true, levels: 23 });
    expect(JSON.stringify(board)).not.toContain(player(42));
    expect(JSON.stringify(board)).not.toContain(String(now));
  });
});

describe("challenge board grouping", () => {
  const plan = getExamplePlan("fortune_pickaxe").state;

  it("ignores presentation order and solver preference and resolves the default version", async () => {
    const key = await boardKey(plan);
    expect(key).toMatch(/^[a-f0-9]{64}$/u);
    const books = [...plan.enchantments].reverse();
    const originalOrder = [...books];
    expect(await boardKey({
      ...plan, enchantments: books, optimizeMode: "preserve-future-work",
      gameVersion: DEFAULT_GAME_VERSION,
    })).toBe(key);
    expect(books).toEqual(originalOrder);
  });

  it("separates different gear, books, levels and release rules", async () => {
    const [first, ...others] = plan.enchantments;
    const keys = await Promise.all([
      boardKey(plan),
      boardKey({ ...plan, gameVersion: "26.2" }),
      boardKey({ ...plan, targetItemId: "axe" }),
      boardKey({ ...plan, enchantments: others }),
      boardKey({ ...plan, enchantments: [{ ...first, level: first.level - 1 }, ...others] }),
      boardKey({ ...plan, enchantments: [{ enchantmentId: "vanishing_curse", level: 1 }, ...others] }),
    ]);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
