// @vitest-environment-options {"url":"https://enchantmentcalculator.com/"}

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteAnalytics } from "@/components/site-analytics";
import { EnchantingTable } from "@/features/table/enchanting-table";

const navigation = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

function getCalls() {
  const queue = (window as Window & { dataLayer?: IArguments[] }).dataLayer ?? [];
  for (const command of queue) {
    expect(Object.prototype.toString.call(command)).toBe("[object Arguments]");
  }
  return queue.map(command => Array.from(command));
}

describe("automatic production analytics", () => {
  beforeEach(() => {
    navigation.pathname = "/";
    window.history.replaceState(null, "", "/");
    localStorage.clear();
    document.head.querySelector("#google-analytics-script")?.remove();
    document.head.querySelector("#microsoft-clarity-script")?.remove();
    delete (window as unknown as Record<string, unknown>).dataLayer;
    delete (window as unknown as Record<string, unknown>).gtag;
    delete (window as unknown as Record<string, unknown>).clarity;
  });

  afterEach(() => cleanup());

  it("does not load analytics away from the production hostname", async () => {
    render(<SiteAnalytics hostname="localhost" />);
    expect(document.querySelector("#google-analytics-script")).toBeNull();
    expect(document.querySelector("#microsoft-clarity-script")).toBeNull();
  });

  it("loads GA4 and Clarity automatically without rendering consent controls", async () => {
    render(<SiteAnalytics hostname="enchantmentcalculator.com" />);
    await waitFor(() => {
      expect(document.querySelector("#google-analytics-script")).not.toBeNull();
      expect(document.querySelector("#microsoft-clarity-script")).not.toBeNull();
    });
    expect(document.querySelector<HTMLScriptElement>("#google-analytics-script")?.src).toContain(
      "googletagmanager.com/gtag/js?id=G-9NRJ5W0EF6",
    );
    expect(document.querySelector<HTMLScriptElement>("#microsoft-clarity-script")?.src).toContain(
      "clarity.ms/tag/y3tct90a9r",
    );
    expect(getCalls()).toContainEqual([
      "config",
      "G-9NRJ5W0EF6",
      expect.objectContaining({ send_page_view: false, page_location: "https://enchantmentcalculator.com/" }),
    ]);
    expect(screen.queryByText("Optional analytics")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Allow analytics" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Only necessary" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cookie settings" })).not.toBeInTheDocument();
  });

  it("counts a table QR landing once when the setup restores before analytics starts", () => {
    navigation.pathname = "/minecraft-enchanting-table-calculator";
    const hash = "#item=sword&material=iron&shelves=9&slot=2&level=8";
    window.history.replaceState(null, "", navigation.pathname + "?via=tiktok&keep=private" + hash);
    render(<StrictMode><EnchantingTable /><SiteAnalytics /></StrictMode>);

    expect(window.location.search).toBe("?keep=private");
    expect(window.location.hash).toBe(hash);
    const calls = getCalls();
    expect(calls.filter(([type]) => type === "event").map(([, name]) => name)).toEqual([
      "page_view", "social_share_landing",
    ]);
    expect(calls.at(-1)).toEqual(["event", "social_share_landing", {
      share_kind: "table", share_target: "tiktok", page_location: window.location.origin + navigation.pathname,
    }]);
    expect(JSON.stringify(calls)).not.toMatch(/private|via=|#item|sword/);
  });

  it("discards an early QR landing if navigation finishes on another page", () => {
    const path = "/minecraft-enchanting-table-calculator";
    window.history.replaceState(null, "", path + "?via=instagram#item=sword&material=iron&shelves=9&slot=2");
    render(<EnchantingTable />).unmount();
    expect(window.location.search).toBe("");
    window.history.replaceState(null, "", "/");
    const { rerender } = render(<SiteAnalytics />);
    navigation.pathname = path;
    window.history.replaceState(null, "", path);
    rerender(<SiteAnalytics />);
    expect(getCalls().filter(([type]) => type === "event").map(([, name]) => name)).toEqual([
      "page_view", "page_view",
    ]);
  });

  it("overrides automatic location defaults and sends one sanitized pageview per route, excluding plan/hash/query changes", () => {
    window.history.replaceState(null, "", "/?private=user-input#plan=private-book-inventory");
    const { rerender } = render(<SiteAnalytics hostname="enchantmentcalculator.com" />);
    expect(getCalls().filter((call) => call[0] === "event" && call[1] === "page_view")).toEqual([
      ["event", "page_view", { page_location: "https://enchantmentcalculator.com/", page_referrer: "" }],
    ]);
    expect(getCalls()).toContainEqual(["set", { page_location: "https://enchantmentcalculator.com/", page_referrer: "" }]);
    expect(JSON.stringify(getCalls())).not.toMatch(/private|#plan|\?private/);
    navigation.pathname = "/minecraft-packed-ice-bricks";
    window.history.replaceState(null, "", "/minecraft-packed-ice-bricks?private=still-private#private");
    rerender(<SiteAnalytics hostname="enchantmentcalculator.com" />);
    expect(getCalls().filter((call) => call[0] === "event" && call[1] === "page_view")).toEqual([
      ["event", "page_view", { page_location: "https://enchantmentcalculator.com/", page_referrer: "" }],
      ["event", "page_view", { page_location: "https://enchantmentcalculator.com/minecraft-packed-ice-bricks", page_referrer: "https://enchantmentcalculator.com/" }],
    ]);
    window.history.replaceState(null, "", "/minecraft-packed-ice-bricks?private=another#plan=another-plan");
    rerender(<SiteAnalytics hostname="enchantmentcalculator.com" />);
    expect(getCalls().filter((call) => call[1] === "page_view")).toHaveLength(2);
    expect(JSON.stringify(getCalls())).not.toMatch(/private|#plan|another-plan/);
  });

  it("ignores a legacy rejection and still loads both services", async () => {
    localStorage.setItem("anvilpilot:analytics-consent:v1", "rejected");
    render(<SiteAnalytics hostname="enchantmentcalculator.com" />);

    await waitFor(() => {
      expect(document.querySelector("#google-analytics-script")).not.toBeNull();
      expect(document.querySelector("#microsoft-clarity-script")).not.toBeNull();
    });
  });
});
