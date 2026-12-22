import type { Metadata } from "next";
import { GuideLinks } from "@/components/guide-links";
import { GuideShot } from "@/components/guide-shot";
import sizes from "@/components/guide-sizes.json";
import { EnchantedBookIcon } from "@/components/icons";
import { calculateTableOdds, defaultTableInput } from "@/domain/table";
import { EnchantingTable } from "@/features/table/enchanting-table";
import styles from "@/features/table/table.module.css";
import { absoluteUrl, secondaryPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

const pathname = "/minecraft-enchanting-table-calculator";
const title = "Minecraft Enchanting Table Calculator • Java Enchantment Odds";
const description =
  "Check Java enchanting table odds by item, material, bookshelves and slot. Compare the visible hint with hidden enchantments, then plan your next anvil step.";

const defaults = secondaryPageMetadata(title, description, pathname, true);
const [width, height] = sizes["table-odds"];
const images = [{ url: "/images/guides/table-odds.png", width, height, alt: "Diamond pickaxe enchanting table odds for Fortune III" }];

export const metadata: Metadata = {
  ...defaults,
  title: { absolute: title },
  openGraph: { ...defaults.openGraph, images },
  twitter: { ...defaults.twitter, images },
};

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      name: "Minecraft Enchanting Table Calculator",
      url: absoluteUrl(pathname),
      image: absoluteUrl(images[0].url),
      description,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: siteConfig.name, item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Enchanting Table Calculator", item: absoluteUrl(pathname) },
      ],
    },
  ],
};

const fortune = calculateTableOdds(defaultTableInput).rows.find(({ id, level }) => id === "fortune" && level === 3)!;

function ShelfLayout() {
  return (
    <section className={styles.layout} aria-labelledby="bookshelf-layout">
      <div>
        <span className="section-kicker">LEVEL 30 SETUP</span>
        <h2 id="bookshelf-layout">Where do the 15 bookshelves go?</h2>
        <p>
          Put the table in the center of a 5 × 5 square. Fill the outer edge with regular
          bookshelves, leaving one space for a doorway. Keep the eight spaces around
          the table empty, including the corners.
        </p>
        <p>
          Check the bottom slot. With all 15 shelves active, it requires level 30.
          You spend only <strong>3 levels and 3 lapis lazuli</strong>. Starting at 30 leaves you at 27.
        </p>
      </div>
      <figure>
        <div className={styles.floor} aria-hidden="true">
          {Array.from({ length: 25 }, (_, i) => {
            const edge = i < 5 || i >= 20 || i % 5 === 0 || i % 5 === 4;
            if (i === 22) return <span key={i} className={styles.door}>↑</span>;
            if (i === 12) return <span key={i} className={styles.center}><EnchantedBookIcon size={32} /></span>;
            return <span key={i} className={edge ? styles.shelf : undefined} />;
          })}
        </div>
        <figcaption>Top view · 15 shelves, a one-block gap and a south entrance</figcaption>
      </figure>
    </section>
  );
}

export default function EnchantingTablePage() {
  return (
    <article className="guide-page field-guide page-width">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <header className="guide-header">
        <span className="section-kicker">JAVA EDITION {siteConfig.gameVersion} · ENCHANTMENT ODDS</span>
        <h1>Minecraft Enchanting Table Calculator</h1>
        <p className="page-lede">
          Pick an item, set your active bookshelves and choose a slot. Compare what the table
          might show with what you could receive, including hidden enchantments.
        </p>
      </header>

      <EnchantingTable />

      <GuideShot shot="table-odds" reverse>
        <h2>What are the odds of Fortune III at level 30?</h2>
        <p>
          Try a diamond pickaxe with 15 bookshelves and the bottom slot.
          The chance of seeing <strong>Fortune III</strong> as the hint is {(fortune.hint * 100).toFixed(1)}%.
          The chance of getting it is <strong>{(fortune.obtain * 100).toFixed(1)}%</strong>,
          because it can also arrive alongside a different hint.
        </p>
        <p>
          Both figures apply before you see the hint. If your table already shows Fortune III,
          taking that offer gives you Fortune III. If it shows Silk Touch, Fortune cannot roll with it.
        </p>
        <a href="#enchanting-table">Try a different setup ↑</a>
      </GuideShot>

      <ShelfLayout />
      <GuideShot shot="table-roll">
        <h2>Keep a good roll and add a book</h2>
        <p>
          Got Fortune III on a new pickaxe? Pick it under <strong>What you got</strong>,
          choose Mending I and open the inventory plan. The pickaxe goes on the left
          and the Mending book goes on the right.
        </p>
        <p>
          Add any hidden enchantments you received and check the book’s prior work before
          calculating. You can then see the level cost before you use the anvil.
        </p>
        <a href="#anvil-handoff">Plan the next merge ↑</a>
      </GuideShot>

      <section>
        <h2>Enchanting table questions</h2>
        <div className="faq-list guide-faq">
          <details>
            <summary>Can the table give me Mending?</summary>
            <p>
              No. Mending is a treasure enchantment. Keep a useful table roll, get a Mending
              book separately and combine them on the anvil. A fresh table roll has zero prior anvil work.
            </p>
          </details>
          <details>
            <summary>How do I reroll the offers?</summary>
            <p>
              Enchant a spare item or book in the top slot for one level and one lapis.
              Put your original item back to check the new offers. Closing the table
              and reopening it keeps the same offers for the same setup.
            </p>
          </details>
          <details>
            <summary>Should I enchant a book or the item?</summary>
            <p>
              If you want a specific pickaxe enchantment, start with the pickaxe.
              Books draw from a wider pool. When a book rolls two or more enchantments,
              Java removes one at random. The book odds here include that step.
            </p>
          </details>
          <details>
            <summary>How are these probabilities calculated?</summary>
            <p>
              The calculator weighs the possible slot levels, adjusts for material
              enchantability and estimates the random power change with a triangular distribution.
              It then checks eligible enchantments, their weights and which extras can coexist.
              Pick the exact level shown in game to narrow the results to that level.
            </p>
            <p>
              These estimates cover standard Java Edition {siteConfig.gameVersion} rules.
              They do not predict your next seed or model Bedrock Edition or custom data packs.
            </p>
          </details>
        </div>
      </section>
      <GuideLinks current="enchanting-table" />
    </article>
  );
}
