// @vitest-environment-options {"url":"https://enchantmentcalculator.com/minecraft-packed-ice-bricks"}

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { LoadoutLibrary } from "@/features/reference/loadout-library";
import { loadoutPresets } from "@/content/loadout-presets";
import { consumeGuideAttribution } from "@/lib/product-analytics";
import { decodePlanState } from "@/lib/share-state";
import { createCatalogSnapshot } from "@/workers/protocol";

vi.mock("next/link", () => ({
  default: ({ onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a {...props} onClick={(event) => { onClick?.(event); event.preventDefault(); }} />
  ),
}));

const gtag = vi.fn();
beforeEach(() => {
  window.history.replaceState(null, "", "/minecraft-packed-ice-bricks");
  (window as Window & { gtag?: ReturnType<typeof vi.fn> }).gtag = gtag;
  gtag.mockClear();
});
afterEach(() => {
  cleanup();
  consumeGuideAttribution("", "");
});

describe("tracked editorial calculator links", () => {
  it("keeps a real anchor with its plan, existing query, name and keyboard behavior", async () => {
    const user = userEvent.setup();
    render(<TrackedGuideLink href="/?keep=value#plan=v1.secret" source="packed_ice" presetId="silk_touch_pickaxe" className="loadout-link" aria-label="Load Silk Touch pickaxe">Load in calculator</TrackedGuideLink>);
    const link = screen.getByRole("link", { name: "Load Silk Touch pickaxe" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveClass("loadout-link");
    const url = new URL(link.getAttribute("href")!, window.location.origin);
    expect(url.hash).toBe("#plan=v1.secret");
    expect(url.searchParams.get("keep")).toBe("value");
    expect(url.searchParams.get("guide_source")).toBe("packed_ice");
    await user.tab();
    expect(link).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "guide_cta_click", {
      guide_source: "packed_ice", preset_id: "silk_touch_pickaxe",
      page_location: "https://enchantmentcalculator.com/minecraft-packed-ice-bricks",
    });
    expect(consumeGuideAttribution(url.search, "")).toEqual({ guide_source: "packed_ice", preset_id: "silk_touch_pickaxe" });
    expect(JSON.stringify(gtag.mock.calls)).not.toMatch(/secret|keep=value|#plan/);
  });

  it("records a middle-click without preventing its normal new-tab navigation", () => {
    render(<TrackedGuideLink href="/#calculator" source="packed_ice">Open calculator</TrackedGuideLink>);
    const event = new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 });
    fireEvent(screen.getByRole("link"), event);
    expect(event.defaultPrevented).toBe(false);
    expect(gtag).toHaveBeenCalledOnce();
  });

  it("gives each of all ten loadouts a controlled ID and a decodable real plan", () => {
    render(<LoadoutLibrary />);
    const links = screen.getAllByRole("link", { name: /Load .* in calculator/ });
    expect(links).toHaveLength(10);
    for (const [index, link] of links.entries()) {
      const url = new URL(link.getAttribute("href")!, window.location.origin);
      expect(url.pathname).toBe("/");
      expect(url.searchParams.get("guide_source")).toBe("enchantments_reference");
      expect(url.searchParams.get("preset_id")).toBe(loadoutPresets[index].id);
      expect(decodePlanState(url.hash.slice(6), createCatalogSnapshot())).toMatchObject({ ok: true, state: { gameVersion: "26.4.1" } });
    }
  });
});
