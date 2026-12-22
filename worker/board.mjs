import { DurableObject } from "cloudflare:workers";
import { updateBoard, retention } from "../src/lib/score-state.ts";

// SQLite-backed synchronous storage. Only the validated route can call this RPC.
export class AnvilBoard extends DurableObject {
  async standings(command) {
    const {storage} = this.ctx;
    const previous = storage.kv.get("scores") ?? [];
    const { rows, board } = updateBoard(previous, command, Date.now());
    if (command.action !== "read" || previous.length !== rows.length) {
      if (rows.length) {
        storage.kv.put("scores", rows);
        await storage.setAlarm(Math.min(...rows.map(r => r.posted)) + retention);
      } else if (previous.length) {
        await storage.deleteAll();
      }
    }
    return board;
  }

  async alarm() {
    await this.standings({action:"read", player:""});
  }
}
