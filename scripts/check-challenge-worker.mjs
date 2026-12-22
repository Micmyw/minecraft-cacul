import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

// Exercise the same local runtime and bundler versions that ship with this project's Wrangler.
const require = createRequire(import.meta.url);
const fromWrangler = createRequire(require.resolve("wrangler"));
const { Miniflare, convertV4MiniflareOptions } = fromWrangler("miniflare");
const { build } = fromWrangler("esbuild");
const { outputFiles } = await build({
  stdin: {
    resolveDir: fileURLToPath(new URL("../", import.meta.url)),
    contents: `
      export { AnvilBoard } from "./worker/board.mjs";
      export default {
        async fetch(request, env) {
          const { key, command } = await request.json();
          return Response.json(await env.ANVIL_BOARDS.getByName(key).standings(command));
        }
      };
    `,
  },
  external: ["cloudflare:workers"],
  format: "esm",
  bundle: true,
  write: false,
});

const name = "challenge-check";
const mf = new Miniflare(convertV4MiniflareOptions({
  name,
  modules: true,
  script: outputFiles[0].text,
  compatibilityDate: "2026-08-17",
  durableObjects: { ANVIL_BOARDS: { className: "AnvilBoard", useSQLite: true } },
  cf: false,
  unsafeRegisterWorker: false,
}));

async function rpc(key, player, action = "read", levels) {
  const response = await mf.dispatchFetch("http://127.0.0.1/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, command: { player, action, levels } }),
  });
  const text = await response.text();
  assert.equal(response.status, 200, text);
  assert.ok(!text.includes(player), "The public board exposed a player token");
  return JSON.parse(text);
}

try {
  const pickaxe = "a".repeat(64);
  const boots = "b".repeat(64);
  const first = "1".repeat(64);
  const second = "2".repeat(64);
  const empty = { top: [], count: 0 };
  assert.deepEqual(await rpc(pickaxe, first), empty);
  await rpc(pickaxe, first, "submit", 27);
  await rpc(pickaxe, second, "submit", 25);
  await rpc(pickaxe, first, "submit", 23);
  await rpc(pickaxe, first, "submit", 27);

  // Drop the in-memory instance so the next request must recover the persisted scores.
  await mf.unsafeEvictDurableObject(name, "AnvilBoard", { name: pickaxe });
  const board = await rpc(pickaxe, second);
  assert.equal(board.count, 2);
  assert.deepEqual(board.top.map(({ rank, levels, mine }) => [rank, levels, mine]), [
    [1, 23, false], [2, 25, true],
  ]);
  assert.deepEqual(board.personal, board.top[1]);
  assert.deepEqual(await rpc(boots, first), empty);
  await rpc(boots, first, "submit", 66);

  await rpc(pickaxe, first, "remove");
  const remaining = await rpc(pickaxe, first);
  assert.equal(remaining.count, 1);
  assert.equal(remaining.personal, undefined);
  assert.equal(remaining.top[0].levels, 25);
  await rpc(pickaxe, second, "remove");
  await mf.unsafeEvictDurableObject(name, "AnvilBoard", { name: pickaxe });
  assert.deepEqual(await rpc(pickaxe, second), empty);
  assert.equal((await rpc(boots, first)).personal.levels, 66);
} finally {
  await mf.dispose();
}
console.log("Local challenge RPC passed for SQLite persistence, ranking, removal and board isolation.");
