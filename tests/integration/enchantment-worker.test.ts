import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  SolveRequest,
  SolverWorkerEvent,
  SolverWorkerRequest,
} from "@/domain/enchanting/types";
import { request } from "../fixtures/ingredients";

describe("real solver Worker message boundary", () => {
  let messages: SolverWorkerEvent[];
  let receive: (event: MessageEvent<SolverWorkerRequest>) => Promise<void>;

  beforeEach(async () => {
    vi.resetModules();
    messages = [];
    vi.stubGlobal("self", {
      postMessage: (message: SolverWorkerEvent) => messages.push(message),
      addEventListener: (_type: string, handler: typeof receive) => { receive = handler; },
    });
    await import("@/workers/enchantment-solver.worker");
  });

  afterEach(() => vi.unstubAllGlobals());

  it("initializes the 26.4.1 catalog with all verified versions", async () => {
    await receive(new MessageEvent("message", { data: { type: "init" } }));
    expect(messages).toMatchObject([{
      type: "ready",
      catalog: { gameVersion: "26.4.1", supportedGameVersions: ["26.2", "26.3", "26.4", "26.4.1"] },
    }]);
  });

  it.each(["26.2", "26.3", "26.4", "26.4.1"] as const)("solves an explicit %s request through the Worker", async (gameVersion) => {
    await receive(new MessageEvent("message", {
      data: { type: "solve", requestId: "known", request: request({ gameVersion }) },
    }));
    expect(messages.at(-1)).toMatchObject({
      type: "success",
      requestId: "known",
      result: { status: "success", totalLevels: 2, quality: "exact-optimal" },
    });
  });

  it("rejects an unknown game version received from an untyped sender", async () => {
    const untyped = { ...request(), gameVersion: "26.4.2" } as unknown as SolveRequest;
    await receive(new MessageEvent("message", {
      data: { type: "solve", requestId: "unknown", request: untyped },
    }));
    expect(messages).toEqual([{
      type: "success",
      requestId: "unknown",
      result: { status: "invalid-input", errors: [expect.stringContaining("26.4.1")] },
    }]);
  });
});
