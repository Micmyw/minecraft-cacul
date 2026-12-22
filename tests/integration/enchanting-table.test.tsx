// @vitest-environment-options {"url":"https://enchantmentcalculator.com/"}

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import EnchantingTablePage, { metadata } from "@/app/minecraft-enchanting-table-calculator/page";
import { solve } from "@/domain/enchanting/solver";
import * as clipboard from "@/features/sharing/clipboard";
import { EnchantingTable } from "@/features/table/enchanting-table";
import { decodePlanState, planStateToSolveRequest } from "@/lib/share-state";
import { siteConfig } from "@/lib/site-config";
import { createCatalogSnapshot } from "@/workers/protocol";

const dialog = HTMLDialogElement.prototype;
const needsDialog = !dialog.showModal;
beforeAll(() => {
  if (!needsDialog) return;
  dialog.showModal = function () { this.open = true; };
  dialog.close = function () { this.open = false; };
});
afterAll(() => {
  if (!needsDialog) return;
  Reflect.deleteProperty(dialog, "showModal");
  Reflect.deleteProperty(dialog, "close");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

function readPlan() {
  const link = screen.getByRole("link", { name: "Open inventory plan" });
  const url = new URL(link.getAttribute("href")!, siteConfig.url);
  expect(url.pathname).toBe("/");
  expect(url.searchParams.get("guide_source")).toBe("enchanting_table");
  expect(url.hash).toMatch(/^#plan=v1\./u);
  const decoded = decodePlanState(url.hash.slice("#plan=".length), createCatalogSnapshot());
  if (!decoded.ok) throw new Error(decoded.error);
  expect(decoded.state.plannerMode).toBe("inventory");
  return planStateToSolveRequest(decoded.state);
}

function chooseRoll(name: string) {
  const select = screen.getByRole("combobox", { name: "What you got" });
  const option = within(select).getByRole<HTMLOptionElement>("option", { name });
  fireEvent.change(select, { target: { value: option.value } });
}

describe("enchanting table calculator", () => {
  it("renders crawlable odds, a shelf layout, a matching canonical and internal screenshot links", () => {
    const pathname = "/minecraft-enchanting-table-calculator";
    expect(metadata).toMatchObject({
      alternates: { canonical: pathname },
      robots: { index: true, follow: true },
      openGraph: { url: pathname, images: [{ url: "/images/guides/table-odds.png" }] },
      twitter: { images: [{ url: "/images/guides/table-odds.png" }] },
    });
    const html = new DOMParser().parseFromString(renderToStaticMarkup(<EnchantingTablePage />), "text/html");
    expect(html.querySelectorAll("h1")).toHaveLength(1);
    expect(html.querySelector("h1")?.textContent).toBe("Minecraft Enchanting Table Calculator");
    expect(html.querySelector("#table-odds")?.textContent).toContain("Fortune III");
    expect(html.querySelector("article")?.textContent).toContain("one-block gap");
    expect(html.querySelector("figure")?.textContent).toContain("19.4%");
    expect(html.querySelector('img[src="/images/guides/table-roll.png"]')).not.toBeNull();
    for (const link of html.querySelectorAll("a")) {
      const href = link.getAttribute("href")!;
      expect(new URL(href, siteConfig.url).origin).toBe(siteConfig.url);
      if (href.startsWith("#")) expect(html.getElementById(href.slice(1))).not.toBeNull();
    }
    const schema = JSON.parse(html.querySelector('script[type="application/ld+json"]')!.textContent!);
    const [app, crumbs] = schema["@graph"];
    expect(app["@type"]).toBe("WebApplication");
    expect(app.url).toBe(siteConfig.url + pathname);
    expect(crumbs.itemListElement.at(-1).item).toBe(app.url);
  });

  it("distinguishes the hint, final chance, minimum level and actual spend", () => {
    render(<EnchantingTable />);
    expect(screen.getByRole("heading", { name: "Diamond Pickaxe odds" })).toBeVisible();
    expect(screen.getByRole("row", { name: /Fortune III 9.0% 19.4%/ })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Level shown in game" })).toBeDisabled();
    expect(screen.getByText(/Requires/)).toHaveTextContent("Requires level 30 · Spend 3 levels + 3 lapis");
    fireEvent.change(screen.getByRole("combobox", { name: "Material" }), { target: { value: "gold" } });
    expect(screen.getByRole("heading", { name: "Golden Pickaxe odds" })).toBeVisible();
    expect(screen.getByText(/Enchantability 22/)).toBeVisible();
    expect(screen.queryByRole("row", { name: /Fortune III 9.0% 19.4%/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Top slot, 1 lapis/ }));
    const level = screen.getByRole("combobox", { name: "Level shown in game" });
    expect(level).toBeEnabled();
    fireEvent.change(level, { target: { value: "10" } });
    expect(screen.getByText(/Requires/)).toHaveTextContent("Requires level 10 · Spend 1 level + 1 lapis");
    fireEvent.change(screen.getByRole("slider"), { target: { value: "0" } });
    expect(level).toHaveValue("");
    fireEvent.click(screen.getByRole("button", { name: /Bottom slot, 3 lapis/ }));
    expect(screen.getByText(/Requires/)).toHaveTextContent("Requires level 3–8");
    expect(screen.getByText(/no usable offer/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Reset table" }));
    expect(screen.getByRole("slider")).toHaveValue("15");
    expect(level).toBeDisabled();
    expect(level).toHaveValue("30");
  });

  it("hands off a real roll with a compatible book and no prior work", async () => {
    render(<EnchantingTable />);
    chooseRoll("Fortune III");
    const book = screen.getByRole("combobox", { name: "Add a book" });
    expect(within(book).queryByRole("option", { name: "Silk Touch I" })).toBeNull();
    expect(book).toHaveValue("mending");
    const plan = readPlan();
    expect(plan.target).toMatchObject({
      itemId: "pickaxe", priorWork: 0, enchantments: [{ enchantmentId: "fortune", level: 3 }],
    });
    expect(plan.sacrifices).toMatchObject([{
      kind: "book", priorWork: 0, enchantments: [{ enchantmentId: "mending", level: 1 }],
    }]);
    expect(await solve(plan)).toMatchObject({ status: "success", legalInSurvival: true });
    fireEvent.click(screen.getByRole("button", { name: "Reset table" }));
    expect(screen.getByRole("combobox", { name: "What you got" })).toHaveDisplayValue("Efficiency IV");
  });

  it("does not suggest spending lapis or making a plan when a slot has no eligible enchantment", () => {
    render(<EnchantingTable />);
    fireEvent.change(screen.getByRole("combobox", { name: "Item" }), { target: { value: "fishing_rod" } });
    fireEvent.change(screen.getByRole("slider"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: /Top slot/ }));
    fireEvent.change(screen.getByRole("combobox", { name: "Level shown in game" }), { target: { value: "1" } });
    expect(screen.getByText(/No eligible enchantments/)).toBeVisible();
    expect(screen.queryByText(/Spend/)).toBeNull();
    expect(screen.queryByRole("link", { name: "Open inventory plan" })).toBeNull();
    expect(document.getElementById("anvil-handoff")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Share setup" }));
    const preview = screen.getByRole("dialog", { name: "Share setup" });
    expect(preview).toHaveTextContent("Fishing Rod · 0 bookshelves · Top slot · level 1");
    expect(preview).toHaveTextContent("No eligible enchantments for this setup.");
    expect(preview).not.toHaveTextContent("chance to receive");
  });

  it("copies just the settings and restores the same roll even after a reload", async () => {
    const gtag = vi.fn();
    vi.stubGlobal("gtag", gtag);
    const copy = vi.spyOn(clipboard, "copyText").mockResolvedValue(undefined);
    const path = "/minecraft-enchanting-table-calculator";
    window.history.replaceState(null, "", path + "?unrelated=private#item=sword");
    const { unmount } = render(<EnchantingTable />);
    fireEvent.change(screen.getByRole("combobox", { name: "Material" }), { target: { value: "iron" } });
    fireEvent.change(screen.getByRole("slider"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: /Middle slot/ }));
    fireEvent.change(screen.getByRole("combobox", { name: "Level shown in game" }), { target: { value: "8" } });
    const original = screen.getByRole("table").textContent;
    fireEvent.click(screen.getByRole("button", { name: "Copy setup link" }));
    expect(await screen.findByText("Link copied")).toBeVisible();
    const shared = copy.mock.calls[0][0];
    expect(shared).toBe(window.location.origin + path + "#item=sword&material=iron&shelves=9&slot=2&level=8");
    expect(gtag.mock.calls.filter(([, name]) => name === "social_share_action")).toEqual([
      ["event", "social_share_action", {
        share_kind: "table", share_target: "clipboard", share_action: "copy_link", page_location: siteConfig.url + path,
      }],
    ]);
    unmount();
    window.history.replaceState(null, "", shared);
    render(<EnchantingTable />);
    expect(screen.getByRole("heading", { name: "Iron Sword odds" })).toBeVisible();
    expect(screen.getByRole("slider")).toHaveValue("9");
    expect(screen.getByRole("combobox", { name: "Level shown in game" })).toHaveValue("8");
    expect(screen.getByRole("table").textContent).toBe(original);
  });

  it("shares the current odds and clean setup URL, then refreshes the preview after edits", async () => {
    const copy = vi.spyOn(clipboard, "copyText").mockResolvedValue(undefined);
    const path = "/minecraft-enchanting-table-calculator";
    const hash = "#item=sword&material=iron&shelves=9&slot=2&level=8";
    window.history.replaceState(null, "", path + "?unrelated=private" + hash);
    render(<EnchantingTable />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Share setup" }));
    const preview = screen.getByRole("dialog", { name: "Share setup" });
    expect(preview).toHaveTextContent("Iron Sword · 9 bookshelves · Middle slot · level 8");
    expect(preview).toHaveTextContent(/% chance to receive/);
    expect(copy).not.toHaveBeenCalled();
    fireEvent.click(await within(preview).findByRole("button", { name: "Copy post" }));
    const message = copy.mock.calls[0][0];
    expect(message).toContain("Iron Sword · 9 bookshelves · Middle slot · level 8");
    expect(message).toContain(siteConfig.url + path + hash);
    expect(message).not.toContain("private");
    fireEvent.click(within(preview).getByRole("button", { name: "Close" }));
    expect(preview).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset table" }));
    fireEvent.click(screen.getByRole("button", { name: "Share setup" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Diamond Pickaxe · 15 bookshelves · Bottom slot · level 30");
  });

  it("attributes only complete, valid shared setups and consumes a tagged landing once under Strict Mode", () => {
    const gtag = vi.fn();
    vi.stubGlobal("gtag", gtag);
    const path = "/minecraft-enchanting-table-calculator";
    const tagged = path + "?via=whatsapp&other=private";
    const hash = "#item=sword&material=iron&shelves=9&slot=2&level=8";
    for (const url of [tagged + "#item=sword", tagged + hash + "0", path + hash]) {
      window.history.replaceState(null, "", url);
      const { unmount } = render(<EnchantingTable />);
      unmount();
    }
    expect(gtag).not.toHaveBeenCalled();
    window.history.replaceState(null, "", tagged + hash);
    render(<StrictMode><EnchantingTable /></StrictMode>);
    expect(gtag.mock.calls).toEqual([
      ["event", "social_share_landing", { share_kind: "table", share_target: "whatsapp", page_location: siteConfig.url + path }],
    ]);
    expect(window.location.search).toBe("?other=private");
    expect(window.location.hash).toBe(hash);
    expect(screen.getByRole("heading", { name: "Iron Sword odds" })).toBeVisible();
  });

  it("falls back to safe defaults for impossible values and offers manual copy if clipboard access fails", async () => {
    const gtag = vi.fn();
    vi.stubGlobal("gtag", gtag);
    vi.spyOn(clipboard, "copyText").mockRejectedValue(new Error("Clipboard blocked"));
    window.history.replaceState(null, "", "/minecraft-enchanting-table-calculator#item=pickaxe&material=leather&shelves=999&slot=5&level=1");
    render(<EnchantingTable />);
    expect(screen.getByRole("row", { name: /Fortune III 9.0% 19.4%/ })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Copy setup link" }));
    const field = await screen.findByRole("textbox", { name: "Select and copy this link" });
    expect(gtag.mock.calls.some(([, name]) => name === "social_share_action")).toBe(false);
    expect(field).toHaveValue(window.location.origin + window.location.pathname + "#item=pickaxe&material=diamond&shelves=15&slot=3");
    fireEvent.change(screen.getByRole("slider"), { target: { value: "11" } });
    expect(field).not.toBeInTheDocument();
  });

  it("starts from a reference link, filters book outcomes and only offers suitable targets", async () => {
    window.history.replaceState(null, "", "/minecraft-enchanting-table-calculator#item=book");
    render(<EnchantingTable />);
    expect(screen.getByRole("heading", { name: "Book odds" })).toBeVisible();
    expect(screen.queryByRole("combobox", { name: "Material" })).toBeNull();
    const search = screen.getByRole("searchbox", { name: "Filter enchantment odds" });
    fireEvent.click(screen.getByRole("button", { name: /Show all/ }));
    expect(screen.getAllByRole("row").length).toBeGreaterThan(8);
    fireEvent.change(search, { target: { value: "mending" } });
    expect(screen.getByText("No matching rolls for this setup.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    fireEvent.change(search, { target: { value: "fortune 3" } });
    expect(screen.getByRole("row", { name: /Fortune III/ })).toBeVisible();
    expect(screen.queryByRole("row", { name: /Fortune II / })).toBeNull();
    expect(screen.queryByRole("row", { name: /Unbreaking/ })).toBeNull();
    chooseRoll("Fortune III");
    const target = screen.getByRole("combobox", { name: "Apply to" });
    expect(within(target).queryByRole("option", { name: "Sword" })).toBeNull();
    fireEvent.change(target, { target: { value: "axe" } });
    const plan = readPlan();
    expect(plan.target).toMatchObject({ itemId: "axe", enchantments: [] });
    expect(plan.sacrifices).toMatchObject([{ kind: "book", enchantments: [{ enchantmentId: "fortune", level: 3 }] }]);
    expect(await solve(plan)).toMatchObject({ status: "success", legalInSurvival: true });
  });
});
