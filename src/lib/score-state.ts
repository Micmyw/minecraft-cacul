import type { Standings } from "../features/sharing/standings";

type Run = { player: string; levels: number; posted: number };
export type BoardRequest = { player: string; action: "read" | "remove" } |
  { player: string; action: "submit"; levels: number };
export type State = Run[];
export const retention = 90 * 24 * 3600 * 1000;
const descriptors = ["Lunar", "Silent", "Ember", "Frost", "Swift", "Moss", "Breezy", "Golden", "Storm", "Copper", "Cinder", "Azure", "Echo", "Amber", "Silver", "Dusk"];
const animals = ["Fox", "Badger", "Wolf", "Raven", "Falcon", "Hare", "Otter", "Finch", "Lynx", "Moth", "Bear", "Owl", "Gecko", "Panda", "Bee", "Cat"];

function alias(player: string) {
  return descriptors[parseInt(player[0],16)] + " " + animals[parseInt(player[1],16)] + " · " + player.slice(2,6).toUpperCase();
}

// One small, ordered list per puzzle. Never expose a browser token, IP address or moves.
export function updateBoard(previous: State, command: BoardRequest, now: number) {
  const rows = previous.filter(row => row.posted + retention > now &&
    (row.player !== command.player || command.action !== "remove"));
  if (command.action === "submit") {
    const old = rows.findIndex(row => row.player === command.player);
    if (old < 0 || command.levels < rows[old].levels) {
      if (old >= 0) rows.splice(old, 1);
      rows.push({player:command.player, levels:command.levels, posted:now});
      rows.sort((a,b) => a.levels - b.levels || a.posted - b.posted);
      if (rows.length > 100) rows.pop();
    }
  }
  let rank = 0;
  const board: Standings = { top: [], count: rows.length };
  rows.forEach(({player, levels}, i) => {
    if (!i || levels !== rows[i-1].levels) rank = i + 1;
    const mine = command.player === player;
    if (i >= 10 && !mine) return;
    const entry = {rank, levels, alias: alias(player), mine};
    if (mine) board.personal = entry;
    if (i < 10) board.top.push(entry);
  });
  return { rows, board };
}
