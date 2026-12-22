import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ThrowingDiscPage, { metadata } from "@/app/minecraft-throwing-disc/page";
import sitemap from "@/app/sitemap";
import { GuideLinks } from "@/components/guide-links";
import { throwingDiscGuide } from "@/content/throwing-disc-guide";

afterEach(cleanup);

const title = "Minecraft Throwing Disc – Recipe, Release Date & Enchantments";
const pageUrl = "https://enchantmentcalculator.com/minecraft-throwing-disc";
const sourceUrls = [
  "https://www.minecraft.net/en-us/article/twitchcon-gamedrop-features",
  "https://minecraft.wiki/w/Throwing_Disc",
  "https://minecraft.wiki/w/First_Drop_2027",
];

type SchemaNode = {
  "@type": string;
  headline?: string;
  description?: string;
  dateModified?: string;
  mainEntityOfPage?: string;
  image?: string;
  author?: { "@type": string; name: string };
  citation?: string[];
  itemListElement?: { name: string; item: string }[];
  mainEntity?: { "@type": string; name: string; acceptedAnswer: { "@type": string; text: string } }[];
};

function graph(): SchemaNode[] {
  return JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!)["@graph"];
}

describe("throwing disc guide factual and SEO contracts", () => {
  it("publishes the exact heading and indexable article metadata", () => {
    expect(metadata).toMatchObject({
      title: { absolute: title },
      alternates: { canonical: "/minecraft-throwing-disc" },
      robots: { index: true, follow: true },
      openGraph: {
        type: "article", title, description: metadata.description,
        url: "/minecraft-throwing-disc", modifiedTime: "2026-12-22",
        images: [{ url: "/minecraft-throwing-disc/opengraph-image", width: 1200, height: 630 }],
      },
      twitter: { card: "summary_large_image", title, images: [{ url: "/minecraft-throwing-disc/opengraph-image" }] },
    });
    expect(metadata.description).toMatch(/Minecraft throwing disc recipe/i);
    expect(metadata.description).toMatch(/tiers/i);
    expect(metadata.description).toMatch(/2027 release/i);
    render(<ThrowingDiscPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Minecraft Throwing Disc" })).toBeVisible();
    expect(document.querySelector(".page-lede")).toHaveTextContent(/four iron ingots around an empty center/i);
  });

  it("distinguishes the release window, the Bedrock experiment and the dated registry check", () => {
    render(<ThrowingDiscPage />);
    const status = screen.getByRole("complementary", { name: "Throwing disc announcement status" });
    expect(status).toHaveTextContent("Unreleased");
    expect(status).toHaveTextContent("No confirmed release date");
    expect(status).toHaveTextContent("Checked December 22, 2026");
    expect(document.querySelector("time")).toHaveAttribute("datetime", "2026-12-22");
    const release = document.querySelector("#release")!;
    expect(release).toHaveTextContent(/November 14, 2026.*TwitchCon San Diego/);
    expect(release).toHaveTextContent(/Bedrock 27\.0\.22 Preview registry.*Off-hand Parity/);
    expect(release).toHaveTextContent(/Wiki.*Q1 2027.*Java Edition 27\.1.*Bedrock Edition 27\.10/);
    expect(release).toHaveTextContent("Mojang has not announced a specific release date");
  });

  it("lists the confirmed mechanics without numeric combat stats", () => {
    render(<ThrowingDiscPage />);
    const mechanics = document.querySelector("#mechanics")!;
    for (const fact of [/boomerang/i, /hard surfaces/i, /farther and faster/i, /multiple entities/i, /decorated pots/i, /unaffected by gravity/i]) {
      expect(mechanics).toHaveTextContent(fact);
    }
    expect(mechanics.textContent).not.toMatch(/\d/u);
  });

  it("shows the four-ingot demonstration and keeps the Wiki upgrade separate", () => {
    const { container } = render(<ThrowingDiscPage />);
    const tool = within(container.querySelector<HTMLElement>('[data-guide-tool="disc-recipe"]')!);
    expect(tool.getByRole("button", { name: "Iron" })).toHaveAttribute("aria-pressed", "true");
    expect(tool.getByRole("heading", { name: "4 iron ingots → 1 disc" })).toBeVisible();
    expect(tool.getByText(/Keep all four corners empty/)).toBeVisible();
    expect(tool.getByText(/Unreleased/)).toBeVisible();
    fireEvent.click(tool.getByRole("button", { name: "Netherite" }));
    expect(tool.getByRole("button", { name: "Netherite" })).toHaveAttribute("aria-pressed", "true");
    expect(tool.getByText(/Minecraft Wiki · Planned upgrade/)).toBeVisible();
    expect(tool.getByText(/Netherite Upgrade template, a Diamond Throwing Disc and a Netherite Ingot/)).toBeVisible();
    expect(tool.queryByText("4 iron ingots → 1 disc")).toBeNull();
  });

  it("lists all material tiers without inventing crafting quantities for the other tiers", () => {
    render(<ThrowingDiscPage />);
    const table = screen.getByRole("table", { name: "Throwing disc material tiers" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((row) => within(row).getByRole("rowheader").textContent)).toEqual(["Copper", "Iron", "Gold", "Diamond", "Netherite"]);
    expect(rows[1]).toHaveTextContent("Mojang showed 4 ingots for 1 disc");
    for (const row of [rows[0], rows[2], rows[3]]) {
      expect(row).toHaveTextContent("Exact layout unverified");
      expect(row.textContent).not.toMatch(/\d/u);
    }
    expect(rows.at(-1)).toHaveTextContent("Diamond Throwing Disc + Netherite Ingot + Netherite Upgrade template");
  });

  it("compares qualitative range, returns, piercing, ricochets, and off-hand behavior", () => {
    render(<ThrowingDiscPage />);
    const table = screen.getByRole("table", { name: "Throwing disc vs trident, crossbow, and bow" });
    expect(within(table).getAllByRole("rowheader").map((cell) => cell.textContent)).toEqual([
      "Throwing Disc", "Trident (Loyalty)", "Crossbow (Piercing)", "Bow",
    ]);
    for (const heading of ["Range", "Returns to thrower", "Pierces entities", "Ricochets", "Off-hand return behavior"]) {
      expect(within(table).getByRole("columnheader", { name: heading })).toBeVisible();
    }
    const disc = within(table).getByRole("row", { name: /^Throwing Disc /u });
    expect(disc).toHaveTextContent(/short.*medium/i);
    expect(disc).toHaveTextContent("Returns to the off-hand when thrown from it");
    expect(within(table).getByRole("row", { name: /^Trident \(Loyalty\)/u })).toHaveTextContent("Returns to inventory");
    expect(table.textContent).not.toMatch(/\d/u);
  });

  it("avoids recommending unconfirmed books and links only to the current calculator", () => {
    render(<ThrowingDiscPage />);
    const section = document.querySelector("#enchantments")!;
    expect(section).toHaveTextContent("Mojang has yet to confirm any enchantments");
    for (const name of ["Loyalty", "Piercing", "Unbreaking", "Mending"]) expect(section).toHaveTextContent(name);
    expect(section).toHaveTextContent(/current Java 26\.4\.1 equipment/);
    expect(screen.getByRole("button", { name: "Enlarge screenshot of Enchantment finder" })).toBeVisible();
    const cta = new URL(screen.getByRole("link", { name: "Open the Minecraft Enchantment Calculator" }).getAttribute("href")!, pageUrl);
    expect(cta.pathname).toBe("/");
    expect(cta.hash).toBe("#calculator");
    expect(cta.searchParams.get("guide_source")).toBe("throwing_disc");
    expect(cta.searchParams.has("preset_id")).toBe(false);
  });

  it("publishes matching Article, breadcrumbs, and visible FAQ questions and answers", () => {
    render(<ThrowingDiscPage />);
    expect(graph().map((node) => node["@type"])).toEqual(["Article", "BreadcrumbList", "FAQPage"]);
    const article = graph().find((node) => node["@type"] === "Article")!;
    expect(article).toMatchObject({
      headline: title, description: metadata.description, dateModified: "2026-12-22",
      mainEntityOfPage: pageUrl, image: `${pageUrl}/opengraph-image`,
      author: { "@type": "Organization", name: "AnvilPilot" }, citation: sourceUrls,
    });
    expect(article.dateModified).toBe(document.querySelector("time")!.getAttribute("datetime"));
    expect(graph().find((node) => node["@type"] === "BreadcrumbList")!.itemListElement).toMatchObject([
      { name: "Home", item: "https://enchantmentcalculator.com" },
      { name: "Throwing Disc", item: pageUrl },
    ]);
    const details = [...document.querySelectorAll(".guide-faq details")];
    expect(details.length).toBeGreaterThanOrEqual(5);
    expect(details.length).toBeLessThanOrEqual(7);
    expect(graph().find((node) => node["@type"] === "FAQPage")!.mainEntity).toEqual(details.map((item) => ({
      "@type": "Question", name: item.querySelector("summary")!.textContent,
      acceptedAnswer: { "@type": "Answer", text: item.querySelector("p")!.textContent },
    })));
    for (const question of [/When is.*throwing disc coming out/i, /snapshots.*previews/i, /throwing disc recipe/i, /throwing disc vs trident/i, /enchantments/i, /Bedrock.*off-hand/i]) {
      expect(details.some((item) => question.test(item.querySelector("summary")!.textContent!))).toBe(true);
    }
  });

  it("names the real sources without external navigation and appends a dated sitemap entry", () => {
    const { container } = render(<ThrowingDiscPage />);
    const sources = screen.getByRole("region", { name: "Sources and announcement checks" });
    expect(container.querySelector('a[href^="http"]')).toBeNull();
    expect(sources).toHaveTextContent("Sofia Dankis");
    expect(sources).toHaveTextContent("Minecraft’s official YouTube community post");
    expect(throwingDiscGuide.reviewedAt).toBe("2026-12-22");
    expect(sitemap().find(({ url }) => url === pageUrl)).toMatchObject({ url: pageUrl, lastModified: new Date("2026-12-22T00:00:00.000Z") });
  });

  it("makes no unsupported numeric combat claims in the guide, social card or structured data", () => {
    const { container } = render(<ThrowingDiscPage />);
    const copy = [container.textContent, metadata.description, JSON.stringify(graph()), JSON.stringify(throwingDiscGuide.socialCard)].join(" ");
    expect(copy).not.toMatch(/\d+\s*(damage|hearts?|seconds?|ticks?|durability)\b/iu);
    expect(copy).not.toMatch(/(?:damage|durability|cooldown|charge time)\s*(?:is|of|:)?\s*\d/iu);
    expect(document.querySelector("#stats")).toHaveTextContent("Damage, durability, cooldown and charge time remain unknown");
  });
  it.each(["prior-work", "too-expensive", "packed-ice", "silk-touch-vs-fortune", "pickaxe-enchantments"] as const)("links here from the %s guide navigation", (current) => {
    render(<GuideLinks current={current} />);
    expect(screen.getByRole("link", { name: "Throwing Disc Guide" })).toHaveAttribute("href", "/minecraft-throwing-disc");
  });

  it("links to the existing guides without linking back to itself", () => {
    render(<ThrowingDiscPage />);
    const related = screen.getByRole("navigation", { name: "Related anvil guides" });
    expect(within(related).queryByRole("link", { name: "Throwing Disc Guide" })).not.toBeInTheDocument();
    for (const path of ["/minecraft-anvil-too-expensive", "/minecraft-prior-work-penalty", "/minecraft-packed-ice-bricks", "/minecraft-silk-touch-vs-fortune", "/minecraft-pickaxe-enchantments", "/minecraft-enchantments"]) {
      expect(within(related).getAllByRole("link").some((link) => link.getAttribute("href") === path)).toBe(true);
    }
    for (const link of within(screen.getByRole("navigation", { name: "On this page" })).getAllByRole("link")) {
      expect(document.getElementById(link.getAttribute("href")!.slice(1))).not.toBeNull();
    }
  });
});
