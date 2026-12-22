import type { Metadata } from "next";
import Link from "next/link";
import { GearPixel } from "@/components/icons/gear-pixel";
import { GuideShot } from "@/components/guide-shot";
import { ArrowRightIcon } from "@/components/icons";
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
          <p>Find a low-cost anvil order and avoid “Too Expensive” in Java Edition {siteConfig.gameVersion}.</p>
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

      <section className="field-index page-width" id="guides">
        <header>
          <div><span className="section-kicker">Build guides</span><h2>What are you enchanting?</h2></div>
          <Link href="/minecraft-enchantments">All {enchantments.length} enchantments <ArrowRightIcon size={18} /></Link>
        </header>
        <nav className="equipment-rail" aria-label="Equipment guides">
          {[
            ["pickaxe", "Pickaxe", "Fortune or Silk Touch", "pickaxe-enchantments"],
            ["sword", "Sword", "Sharpness or Smite", "sword-enchantments"],
            ["boots", "Boots", "Depth Strider or Frost Walker", "boots-enchantments"],
            ["bow", "Bow", "Infinity or Mending", "infinity-vs-mending"],
          ].map(([item, name, note, path]) => (
            <Link key={item} href={"/minecraft-" + path}><GearPixel itemId={item} size={46} />
              <span>{name}<small>{note}</small></span>
            </Link>
          ))}
        </nav>
        <GuideShot shot="challenge" />
        <GuideShot shot="table-odds" reverse />
        <GuideShot shot="pickaxe">
          <h2>Why Enchantment Order Matters</h2>
          <p>Apply all four books to a fresh Fortune pickaxe one at a time and you’ll spend 27 levels. Combine Unbreaking III with Mending I first and use that pair in the right place to finish for 23.</p>
          <p>Each anvil use raises the penalty on the result. One expensive step can block the whole build, even if the total looks affordable.</p>
          <Link href="/minecraft-pickaxe-enchantments#anvil-order">Follow the 23-level order <ArrowRightIcon size={17} /></Link>
        </GuideShot>
        <div className="guide-pair"><GuideShot shot="anvil-budget" /><GuideShot shot="anvil-limit" /></div>
        <GuideShot shot="silk-result" reverse />
        <div className="guide-pair"><GuideShot shot="ice" /><GuideShot shot="disc" /></div>
      </section>
      <div className="field-notes page-width">
        <section>
          <div><span className="section-kicker">Getting started</span><h2>How to Use the Calculator</h2></div>
          <ol>
            <li><strong>Choose the item.</strong> Start with a sword, pickaxe or another piece of gear.</li>
            <li><strong>Describe your materials.</strong> Use Quick Plan for fresh books. For combined books or used gear, enter the enchantments and prior work in Inventory Plan.</li>
            <li><strong>Follow the slots.</strong> Put the item you’re keeping on the left. Tick off each step and use its numbered result in later steps.</li>
          </ol>
        </section>
        <section>
          <div><span className="section-kicker">Result quality</span><h2>Exact Optimal vs Best Found</h2></div>
          <p>For up to eight books, the calculator checks every possible order for your goal. With nine to 32 books, it checks a limited set and labels the result Best Found. A cheaper order may exist.</p>
        </section>
        <section>
          <div><span className="section-kicker">Supported ruleset</span><h2>Java Edition Scope</h2></div>
          <p>New plans use Java Edition {siteConfig.gameVersion}. Saved plans and older links keep their ruleset. You can switch versions before calculating. The anvil planner excludes Bedrock rules, equipment sacrifices, renaming, material repairs, durability merging, mods, datapacks and snapshots.</p>
        </section>
        <section>
          <div><span className="section-kicker">Common questions</span><h2>FAQ</h2></div>
          <div className="faq-list">
            <details><summary>What does prior work mean?</summary><p>Prior work is the number of earlier anvil operations in an item&apos;s history. The penalty follows 2ⁿ − 1, so it grows quickly.</p></details>
            <details><summary>Why can a valid enchantment plan still be Too Expensive?</summary><p>Survival blocks any single anvil step at 40 levels or more. Earlier combinations can raise the final item&apos;s prior-work penalty past that limit.</p></details>
            <details><summary>Can I share a calculation?</summary><p>Choose Share build card to send a post to a group, save a PNG or make a vertical story. The link opens an editable copy of your build after your friend previews the order and chooses Use this build. Copy Share Link still opens the inputs directly.</p></details>
            <details><summary>How do I challenge a friend?</summary><p>Open Anvil challenge in Quick Plan. Play the starter pickaxe or choose two to eight compatible books for your own item. Finish the merges, then choose a platform or share a QR card. Your friend gets the same books and a score to match or beat. You can also post your best result to the leaderboard.</p></details>
            <details><summary>Does a mixed book keep every enchantment?</summary><p>No. When a book is applied to an item, enchantments that do not apply to that item are discarded and shown as a warning.</p></details>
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
