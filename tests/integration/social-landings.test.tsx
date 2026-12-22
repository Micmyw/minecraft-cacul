// @vitest-environment-options {"url":"https://enchantmentcalculator.com/"}

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CalculatorShell } from "@/features/planner/calculator-shell";
import { getExamplePlan } from "@/features/planner/example-plans";
import { encodeBuild } from "@/features/sharing/build-link";
import { encodeRelay } from "@/features/sharing/relay";
import type { SharingView } from "@/features/sharing/use-sharing";
import { createCatalogSnapshot } from "@/workers/protocol";

vi.mock("@/workers/worker-client", () => ({
  EnchantmentSolverClient: class {
    async getCatalog() { return createCatalogSnapshot(); }
    terminate() {}
  },
}));

vi.mock("@/features/sharing/sharing-dialog", () => ({
  SharingDialog: ({ view }: { view: SharingView }) => <div role="dialog">{view.kind}</div>,
}));

const pickaxe = getExamplePlan("fortune_pickaxe").state;
const relay = encodeRelay(pickaxe, [[0, 2], [3, 4], [0, 3], [0, 1]], true);
const build = encodeBuild(pickaxe);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("social link decoding on arrival", () => {
  it.each([
    { hash: build, kind: "build", events: ["build_link_open"] },
    { hash: relay, kind: "challenge", events: ["challenge_link_open", "challenge_reshare_open", "challenge_open"] },
  ])("counts a valid $kind link once before the ordinary open events", async ({ hash, kind, events }) => {
    const gtag = vi.fn();
    vi.stubGlobal("gtag", gtag);
    const state = { router: "untouched" };
    const preserved = "?keep=a%20b&fbclid=private";
    window.history.replaceState(state, "", "/" + preserved + "&via=x&guide_source=packed_ice" + hash);
    render(<CalculatorShell />);
    expect(await screen.findByRole("dialog")).toHaveTextContent(kind);
    expect(window.history.state).toEqual(state);
    expect(window.location.search).toBe(preserved);
    expect(window.location.hash).toBe(hash);
    expect(gtag.mock.calls.map(([, name]) => name)).toEqual(["social_share_landing", ...events]);
    expect(gtag.mock.calls[0][2]).toEqual({
      share_kind: kind, share_target: "x", page_location: window.location.origin + "/",
    });
    expect(JSON.stringify(gtag.mock.calls)).not.toMatch(/private|fbclid|packed_ice|pickaxe|#build|#relay/);

    cleanup();
    gtag.mockClear();
    render(<CalculatorShell />);
    expect(await screen.findByRole("dialog")).toHaveTextContent(kind);
    expect(gtag.mock.calls.map(([, name]) => name)).toEqual(events);
  });

  it.each(["#relay=broken", "#build=broken"])("does not attribute %s even with a valid marker", async hash => {
    const gtag = vi.fn();
    vi.stubGlobal("gtag", gtag);
    window.history.replaceState(null, "", "/?via=whatsapp" + hash);
    render(<CalculatorShell />);
    expect(await screen.findByRole("dialog")).toHaveTextContent("broken");
    expect(window.location.search).toBe("?via=whatsapp");
    expect(gtag).not.toHaveBeenCalled();
  });
});
