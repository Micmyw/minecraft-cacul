import type { Metadata } from "next";
import Link from "next/link";
import { GuideShot } from "@/components/guide-shot";
import sizes from "@/components/guide-sizes.json";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { items, dataMetadata } from "@/data/java/catalog";
import { EnchantmentExplorer } from "@/features/reference/enchantment-explorer";
import { enchantmentList } from "@/features/reference/enchantment-list";
import styles from "@/features/reference/reference.module.css";
import { formatIsoDate } from "@/lib/date-format";
import { secondaryPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

const title = `Minecraft Enchantments List – All ${enchantmentList.length} Effects & Max Levels`;
const description =
  `Browse all ${enchantmentList.length} Minecraft Java ${siteConfig.gameVersion} enchantments in alphabetical order. Search by effect or item and check max levels, conflicts and anvil costs.`;
const pathname = "/minecraft-enchantments";
const [width, height] = sizes.trident;
const images = [{
  url: "/images/guides/trident.png", width, height,
  alt: "Trident enchantments, max levels, book costs and conflicts for Java Edition",
}];

export const metadata: Metadata = {
  ...secondaryPageMetadata(title, description, pathname, true),
  title: { absolute: title },
  openGraph: {
    type: "website",
    url: pathname,
    siteName: siteConfig.name,
    title,
    description,
    images,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images,
  },
};

const itemListSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: `Minecraft Java ${siteConfig.gameVersion} enchantments`,
  numberOfItems: enchantmentList.length,
  itemListElement: enchantmentList.map((enchantment, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: enchantment.name,
    url: `${siteConfig.url}${pathname}#${enchantment.id}`,
  })),
};

export default function EnchantmentReferencePage() {
  return (
    <article className={`reference-page field-guide page-width ${styles.page}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemListSchema).replaceAll("<", "\\u003c"),
        }}
      />
      <header className="reference-header guide-header">
        <div>
          <div className={styles.meta}>
            <span>Java {siteConfig.gameVersion}</span>
            <span>{enchantmentList.length} enchantments</span>
            <span>{items.length} item groups</span>
          </div>
          <h1>Minecraft Enchantments List</h1>
          <p className="page-lede">
            Browse all {enchantmentList.length} enchantments from A to Z or search by effect. Pick your gear to see
            what you can roll. Open a row for compatible items and <a href="#enchantment-weight">enchantment weight</a>.
          </p>
        </div>
      </header>

      <EnchantmentExplorer />
      <GuideShot shot="table-odds">
        <h2 id="enchantment-weight">What does enchantment weight mean?</h2>
        <p>
          Weight controls how likely an eligible enchantment is to be picked. For a pickaxe at
          a modified enchanting level of 30, Efficiency III has weight 10, Unbreaking III has 5,
          Fortune II has 2 and Silk Touch I has 1.
        </p>
        <p>
          That gives Fortune II a <strong>2 in 18</strong> chance on the first draw and Silk Touch I
          a <strong>1 in 18</strong> chance. Java adjusts the displayed level internally, and
          extra draws can add more enchantments. Mending has weight 2 but never enters the table pool.
        </p>
        <Link href="/minecraft-enchanting-table-calculator#item=pickaxe&material=diamond&shelves=15&slot=3">See final odds for a diamond pickaxe</Link>
      </GuideShot>

      <section className="reference-faq" aria-labelledby="reference-faq-title">
        <h2 id="reference-faq-title">Enchantment FAQ</h2>
        <div className="faq-list guide-faq">
          <details>
            <summary>Can I get Sharpness on an axe at the enchanting table?</summary>
            <p>Use an enchanted book and an anvil for your axe. Sharpness can roll directly on a <Link href="/minecraft-sword-enchantments">sword</Link> or spear. Similarly, Thorns can roll directly on a chestplate, while <Link href="/minecraft-boots-enchantments">boots</Link> need a book.</p>
          </details>
          <details>
            <summary>What does the max book cost include?</summary>
            <p>It covers a single max-level enchantment transferred from a fresh book to fresh, compatible gear. For example, Fortune III costs 2 × 3 = 6 levels. Prior work on either input and extra enchantments can raise the price.</p>
          </details>
          <details>
            <summary>Can I roll every enchantment at its maximum level?</summary>
            <p>Table eligibility only tells you whether the enchantment belongs in the pool. Its level depends on your material, bookshelves and offer. Weight affects selection among eligible enchantments. For a specific setup, use the <Link className="inline-link" href="/minecraft-enchanting-table-calculator">enchanting table calculator</Link>.</p>
          </details>
          <details>
            <summary>Why are there {items.length} item groups instead of every material variant?</summary>
            <p>Material variants with the same enchantment compatibility share a group. For example, diamond and iron swords take the same enchantments, but their odds at the table can differ.</p>
          </details>
          <details>
            <summary>Does Treasure mean the enchantment is always tradeable?</summary>
            <p>No. Treasure, trading and enchanting-table availability use separate tags. For example, both Mending and Soul Speed are treasure enchantments, but only Mending carries the tradeable tag. Actual offers depend on the villager and world settings.</p>
          </details>
          <details>
            <summary>Can incompatible enchantments be combined in Survival?</summary>
            <p>No. A bow can take <Link href="/minecraft-infinity-vs-mending">Infinity or Mending</Link>, and a pickaxe can take <Link href="/minecraft-silk-touch-vs-fortune">Silk Touch or Fortune</Link>. In each pair, choosing one rules out the other.</p>
          </details>
          <details>
            <summary>Which Minecraft version does this list use?</summary>
            <p>Java {siteConfig.gameVersion} is the default for new plans. Existing Java 26.4, 26.3 and 26.2 links and saved drafts keep their original rules. The list covers Java Edition and excludes Bedrock and snapshots.</p>
          </details>
        </div>
      </section>

      <aside className={styles.source} aria-label="Catalog verification">
        <strong>Verified {formatIsoDate(dataMetadata.verifiedAt)}</strong>
        <p>We checked levels, costs, item compatibility, trade and table tags, and conflicts against Mojang&apos;s Java {siteConfig.gameVersion} client data pack {dataMetadata.dataPackVersion}.</p>
      </aside>
      <nav className="reference-links" aria-label="Continue from the enchantment reference">
        <TrackedGuideLink href="/#calculator" source="enchantments_reference">Open the anvil calculator</TrackedGuideLink>
        <Link href="/minecraft-prior-work-penalty">Learn prior-work penalties</Link>
        <Link href="/minecraft-anvil-too-expensive">Fix Too Expensive plans</Link>
        <Link href="/minecraft-packed-ice-bricks">Gather ice for Packed Ice Bricks</Link>
        <Link href="/minecraft-silk-touch-vs-fortune">Compare Silk Touch and Fortune</Link>
        <Link href="/minecraft-pickaxe-enchantments">Plan pickaxe enchantments</Link>
        <Link href="/minecraft-throwing-disc">Minecraft throwing disc guide</Link>
      </nav>
    </article>
  );
}
