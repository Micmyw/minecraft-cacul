import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ThrowingDiscPage, { metadata } from "@/app/minecraft-throwing-disc/page";
import sitemap from "@/app/sitemap";
import { GuideLinks } from "@/components/guide-links";
import { throwingDiscGuide } from "@/content/throwing-disc-guide";

afterEach(cleanup);

const title = "Minecraft Throwing Disc: How It Works, Tiers & Enchantments (2027 Drop)";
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
        url: "/minecraft-throwing-disc", modifiedTime: "2026-11-16",
        images: [{ url: "/minecraft-throwing-disc/opengraph-image", width: 1200, height: 630 }],
      },
      twitter: { card: "summary_large_image", title, images: [{ url: "/minecraft-throwing-disc/opengraph-image" }] },
    });
    expect(metadata.description?.toLowerCase()).toContain("throwing disc minecraft");
    expect(metadata.description).toMatch(/announc/i);
    expect(metadata.description).toMatch(/tiers/i);
    expect(metadata.description).toMatch(/stats and enchantments are not announced/i);
    render(<ThrowingDiscPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeVisible();
    const lede = document.querySelector(".page-lede")!.textContent!;
    expect(lede.split(/(?<=[.!?])\s+/u)).toHaveLength(3);
  });

  it("shows the announcement, unplayable status, attributed release window, and review date", () => {
    render(<ThrowingDiscPage />);
    const status = screen.getByRole("complementary", { name: "Throwing disc announcement status" });
    expect(within(status).getAllByRole("listitem")).toHaveLength(3);
    expect(status).toHaveTextContent(/Announced.*November 14, 2026.*TwitchCon San Diego/);
    expect(status).toHaveTextContent("Not in snapshots or previews yet");
    expect(status).toHaveTextContent(/Expected in the first 2027 drop.*Wiki: Q1 2027/);
    expect(status).toHaveTextContent("Last verified November 16, 2026");
    expect(document.querySelector("time")).toHaveAttribute("datetime", "2026-11-16");
    const release = document.querySelector("#release")!;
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

  it("lists all material tiers with unannounced crafting quantities and stats", () => {
    render(<ThrowingDiscPage />);
    const table = screen.getByRole("table", { name: "Throwing disc tiers, obtaining, and unannounced stats" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((row) => within(row).getByRole("rowheader").textContent)).toEqual(["Copper", "Iron", "Gold", "Diamond", "Netherite"]);
    for (const row of rows) {
      const cells = within(row).getAllByRole("cell");
      expect(cells.slice(1).map((cell) => cell.textContent)).toEqual([
        "Not announced", "Not announced", "Not announced", "Not announced",
      ]);
      expect(row.textContent).not.toMatch(/\d/u);
    }
    for (const row of rows.slice(0, -1)) expect(row).toHaveTextContent(/Crafting/);
    expect(rows.at(-1)).toHaveTextContent("Smithing: Diamond Throwing Disc + Netherite Ingot + Netherite Upgrade template");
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

  it("labels every suggested enchantment as speculation and links only to the current calculator", () => {
    render(<ThrowingDiscPage />);
    const section = document.querySelector("#enchantments")!;
    expect(section).toHaveTextContent("Usable enchantments: Not announced");
    const speculation = within(section as HTMLElement).getByRole("complementary", { name: "Possibly related enchantments (speculation)" });
    expect(within(speculation).getByRole("heading", { name: "Possibly related enchantments (speculation)" })).toBeVisible();
    for (const name of ["Loyalty", "Piercing", "Unbreaking", "Mending"]) expect(speculation).toHaveTextContent(name);
    expect(speculation).toHaveTextContent("None is confirmed for the throwing disc");
    expect(speculation.textContent).not.toMatch(/\d|\b[IVX]+\b/u);
    expect(section).toHaveTextContent(/Once the throwing disc appears in a snapshot.*add it to the calculator/);
    expect(section).toHaveTextContent(/current Java 26\.3 weapons only/);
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
      headline: title, description: metadata.description, dateModified: "2026-11-16",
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

  it("links the real sources and appends a dated sitemap entry", () => {
    render(<ThrowingDiscPage />);
    const sources = screen.getByRole("region", { name: "Sources and announcement checks" });
    expect(within(sources).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(sourceUrls);
    expect(sources).toHaveTextContent("Sofia Dankis");
    expect(throwingDiscGuide.reviewedAt).toBe("2026-11-16");
    expect(sitemap().at(-1)).toMatchObject({ url: pageUrl, lastModified: new Date("2026-11-16T00:00:00.000Z") });
  });

  it("keeps numeric claims confined to the supplied dates, release labels, and calculator version", () => {
    const { container } = render(<ThrowingDiscPage />);
    const visibleCopy = container.cloneNode(true) as HTMLElement;
    visibleCopy.querySelectorAll("script").forEach((script) => script.remove());
    const schemaCopy = JSON.stringify(graph(), (key, value) => key === "position" ? undefined : value);
    const copy = `${visibleCopy.textContent} ${metadata.description} ${schemaCopy} ${JSON.stringify(throwingDiscGuide.socialCard)}`;
    const withoutApprovedLabels = copy
      .replaceAll("2026-11-16", "")
      .replaceAll("November 16, 2026", "")
      .replaceAll("November 14, 2026", "")
      .replaceAll("Q1 2027", "")
      .replaceAll("2027", "")
      .replaceAll("27.10", "")
      .replaceAll("27.1", "")
      .replaceAll("26.3", "");
    expect(withoutApprovedLabels).not.toMatch(/\d/u);
    const stats = document.querySelector("#stats")!;
    for (const stat of ["Damage", "Durability", "Cooldown", "Charge time", "Usable enchantments"]) {
      expect(stats).toHaveTextContent(`${stat}: Not announced`);
    }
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
