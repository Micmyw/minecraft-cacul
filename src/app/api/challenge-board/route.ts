import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextRequest, NextResponse } from "next/server";
import { decodeRelay } from "@/features/sharing/relay";
import { boardKey, digest, type Standings } from "@/features/sharing/standings";
import { updateBoard, type BoardRequest, type State } from "@/lib/score-state";
import { createCatalogSnapshot } from "@/workers/protocol";

type Bindings = {
  ANVIL_BOARDS: { getByName(key:string): { standings(input:BoardRequest):Promise<Standings> } };
  SCORE_LIMIT: { limit(options:{key:string}):Promise<{success:boolean}> };
};
const localBoards = new Map<string, State>();
const catalog = createCatalogSnapshot();
const headers = {"Cache-Control":"private, no-store","X-Robots-Tag":"noindex"};
const fail = (status: number) => NextResponse.json({ error: status }, { status, headers });

async function body(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  let length = 0;
  const decoder = new TextDecoder();
  let text = "";
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    length += chunk.value.length;
    if (length > 1024) { await reader.cancel(); return; }
    text += decoder.decode(chunk.value, {stream:true});
  }
  return JSON.parse(text + decoder.decode());
}

export async function POST(request: NextRequest) {
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(request.headers.get("host") ?? "") &&
    !request.headers.has("cf-connecting-ip");
  const origin = local ? "http://" + request.headers.get("host") : "https://enchantmentcalculator.com";
  if (request.headers.get("origin") !== origin) return fail(403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return fail(415);
  const data = await body(request).catch(() => null);
  if (!data || typeof data.key !== "string" || !/^[a-f0-9]{64}$/.test(data.key)) return fail(400);
  const key: string = data.key;
  const cookie = local ? "anvil-local" : "__Host-anvil";
  const prior = request.cookies.get(cookie)?.value;
  const id = prior && /^[a-f0-9-]{36}$/.test(prior) ? prior : crypto.randomUUID();
  const player = await digest(key + ":" + id);
  let command: BoardRequest;
  if (data.action === "submit" && typeof data.relay === "string") {
    // Verify the complete move sequence. No reported score or player name is accepted.
    const game = decodeRelay(data.relay, catalog);
    if (!game || await boardKey(game.plan) !== key) return fail(400);
    command = {action:"submit", levels:game.score, player};
  } else if (data.action === "read" || data.action === "remove") {
    command = {action:data.action, player};
  } else return fail(400);

  let board: Standings;
  if (local) {
    // next start has no co-located Worker. Local results are labelled and ephemeral.
    const result = updateBoard(localBoards.get(key) ?? [], command, Date.now());
    if (result.rows.length) localBoards.set(key,result.rows);
    else localBoards.delete(key);
    board = {...result.board, local:true};
  } else {
    try {
      const env = getCloudflareContext().env as unknown as Bindings;
      const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
      if (command.action !== "read" && !(await env.SCORE_LIMIT.limit({key:ip})).success) return fail(429);
      board = await env.ANVIL_BOARDS.getByName(key).standings(command);
    } catch {
      return fail(503);
    }
  }
  const response = NextResponse.json(board, {headers});
  if (command.action === "submit" && board.personal) {
    response.cookies.set(cookie, id, {
      httpOnly:true, secure:!local, sameSite:"strict", path:"/", maxAge:90*24*3600,
    });
  }
  return response;
}
