import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertIcon,
  ArrowRightIcon,
  CompassIcon,
  EnchantedBookIcon,
  GemIcon,
  ToolIcon,
} from "@/components/icons";
import { CalculatorShell } from "@/features/planner/calculator-shell";
import { enchantments, dataMetadata } from "@/data/java/catalog";
import { formatIsoDate } from "@/lib/date-format";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Minecraft Enchantment Calculator – Best Anvil Order",
  description:
    "Plan a lower-cost Minecraft anvil order, compare XP costs, and avoid Too Expensive. Free Java Edition enchantment planner with shareable steps.",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

const applicationSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: siteConfig.productName,
  alternateName: siteConfig.name,
  url: siteConfig.url,
  description: metadata.description,
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Any operating system with a modern web browser",
  browserRequirements: "Requires JavaScript and Web Worker support",
  softwareVersion: siteConfig.productVersion,
  softwareRequirements: `Minecraft ${siteConfig.edition} ${siteConfig.gameVersion}`,
  isAccessibleForFree: true,
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(applicationSchema).replaceAll("<", "\\u003c"),
        }}
      />
      <div className="workshop">
        <header className="workshop-title page-width">
          <h1>Minecraft <span>Enchantment Calculator</span></h1>
          <p>Find a low-cost anvil order and avoid “Too Expensive” in Java Edition.</p>
        </header>
        <section
          id="calculator"
          className="calculator-section page-width"
          aria-labelledby="calculator-heading"
          data-clarity-mask="true"
        >
          <h2 id="calculator-heading" className="sr-only">Build your anvil plan</h2>
          <CalculatorShell />
        </section>
      </div>

      <div className="content-sections page-width">
        <section>
          <span className="section-kicker">COST LOGIC</span>
          <h2>Why Enchantment Order Matters</h2>
          <p>
            Combining items on an anvil increases their prior-work penalty. Combining the same books in a
            different tree can change both the total levels you spend and the cost of
            the final step. A step costing 40 levels or more cannot be completed in
            Survival, even when the enchantments themselves are valid.
          </p>
        </section>
        <section>
          <span className="section-kicker">GETTING STARTED</span>
          <h2>How to Use the Calculator</h2>
          <ol className="how-list">
            <li><span>1</span><div><strong>Choose the item</strong><p>Select a functional item type such as Sword, Pickaxe, Mace, or Spear.</p></div></li>
            <li><span>2</span><div><strong>Describe your materials</strong><p>Use fresh books in Quick Plan, or enter real prior work and mixed books in Inventory Plan.</p></div></li>
            <li><span>3</span><div><strong>Follow the slots</strong><p>Follow the left and right slots in order. Tick off each step as you go and use the numbered results in later steps.</p></div></li>
          </ol>
        </section>
        <section className="quality-explainer">
          <span className="section-kicker">RESULT QUALITY</span>
          <h2>Exact Optimal vs Best Found</h2>
          <div className="explainer-grid">
            <article><strong>Exact Optimal</strong><p>For up to eight books, the calculator checks every possible order for your goal.</p></article>
            <article><strong>Best Found</strong><p>With nine to 32 books, the calculator checks a limited set of orders. A cheaper order may exist.</p></article>
          </div>
        </section>
        <section>
          <span className="section-kicker">SUPPORTED RULESET</span>
          <h2>Java Edition Scope</h2>
          <p>
            New plans use Minecraft Java Edition {siteConfig.gameVersion} enchantment costs,
            compatibility, prior work, and mixed enchanted books. Existing Java 26.2
            links and saved drafts retain their ruleset. Select the version shown in
            the workbench before calculating. This tool does not
            calculate Bedrock rules, equipment sacrifices, renaming, material repairs,
            durability merging, mods, datapacks, or snapshots.
          </p>
        </section>
        <section>
          <span className="section-kicker">COMMON QUESTIONS</span>
          <h2>FAQ</h2>
          <div className="faq-list">
            <details><summary>What does prior work mean?</summary><p>Prior work is the number of earlier anvil operations in an item&apos;s history. The penalty follows 2ⁿ − 1, so it grows quickly.</p></details>
            <details><summary>Why can a valid enchantment plan still be Too Expensive?</summary><p>Survival blocks any single anvil step at 40 levels or more. Earlier combinations can raise the final item&apos;s prior-work penalty past that limit.</p></details>
            <details><summary>Can I share a calculation?</summary><p>Choose Share build card to save a PNG or copy a post. The link in the post opens a preview with the anvil order. Your friend can use the build and edit it. Copy Share Link still opens the inputs directly.</p></details>
            <details><summary>How do I challenge a friend?</summary><p>Open Anvil challenge in Quick Plan. Play the starter pickaxe or choose two to eight compatible books for your own item. Finish the merges and copy your challenge. Your friend gets the same books and a score to match or beat.</p></details>
            <details><summary>Does a mixed book keep every enchantment?</summary><p>No. When a book is applied to an item, enchantments that do not apply to that item are discarded and shown as a warning.</p></details>
          </div>
        </section>
        <section id="guides" className="guide-discovery">
          <span className="section-kicker">DEEPER GUIDES</span>
          <h2>Enchantment and gathering guides</h2>
          <div className="guide-discovery-links">
            <Link href="/minecraft-enchantments"><span className="guide-link-icon" aria-hidden="true"><EnchantedBookIcon size={27} /></span><span className="guide-link-copy"><strong>Minecraft Enchantments Reference</strong><span>Browse all {enchantments.length} Java {siteConfig.gameVersion} enchantments, item groups, costs, availability, and conflicts.</span></span><ArrowRightIcon className="guide-link-arrow" size={18} /></Link>
            <Link href="/minecraft-prior-work-penalty"><span className="guide-link-icon" aria-hidden="true"><CompassIcon size={27} /></span><span className="guide-link-copy"><strong>Prior Work Penalty</strong><span>See the 2^n − 1 table and how combined items inherit their next prior-work count.</span></span><ArrowRightIcon className="guide-link-arrow" size={18} /></Link>
            <Link href="/minecraft-anvil-too-expensive"><span className="guide-link-icon danger" aria-hidden="true"><AlertIcon size={25} /></span><span className="guide-link-copy"><strong>Why the Anvil Says Too Expensive</strong><span>Understand the 40-level single-step limit and which order problems can be fixed.</span></span><ArrowRightIcon className="guide-link-arrow" size={18} /></Link>
            <Link href="/minecraft-packed-ice-bricks"><span className="guide-link-icon" aria-hidden="true"><ToolIcon size={27} /></span><span className="guide-link-copy"><strong>Packed Ice Bricks Guide</strong><span>See crafting and stonecutter yields for Java 26.4 and Bedrock 26.70.</span></span><ArrowRightIcon className="guide-link-arrow" size={18} /></Link>
            <Link href="/minecraft-silk-touch-vs-fortune"><span className="guide-link-icon" aria-hidden="true"><GemIcon size={27} /></span><span className="guide-link-copy"><strong>Silk Touch vs Fortune</strong><span>Choose the right mining tool for ores and intact blocks, then load either pickaxe build.</span></span><ArrowRightIcon className="guide-link-arrow" size={18} /></Link>
            <Link href="/minecraft-pickaxe-enchantments"><span className="guide-link-icon" aria-hidden="true"><ToolIcon size={27} /></span><span className="guide-link-copy"><strong>Best Pickaxe Enchantments</strong><span>Compare two four-enchantment builds and follow a fresh-book anvil order with checked costs.</span></span><ArrowRightIcon className="guide-link-arrow" size={18} /></Link>
            <Link href="/minecraft-throwing-disc"><span className="guide-link-icon" aria-hidden="true"><ToolIcon size={27} /></span><span className="guide-link-copy"><strong>Minecraft Throwing Disc</strong><span>See the announced mechanics and material tiers for the first 2027 drop, plus what remains unannounced.</span></span><ArrowRightIcon className="guide-link-arrow" size={18} /></Link>
          </div>
        </section>
        <aside className="scope-note">
          <strong>Independent tool</strong>
          <p>AnvilPilot is an unofficial planning aid and is not approved by or associated with Mojang or Microsoft. Catalog verified {formatIsoDate(dataMetadata.verifiedAt)}.</p>
        </aside>
      </div>
    </>
  );
}
