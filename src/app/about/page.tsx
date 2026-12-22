import type { Metadata } from "next";
import Link from "next/link";
import {
  AnvilIcon,
  ArrowRightIcon,
  BrandMark,
  CheckIcon,
  CompassIcon,
  EnchantedBookIcon,
  GemIcon,
  InventoryCrateIcon,
  SparkIcon,
  ToolIcon,
} from "@/components/icons";
import { enchantments, items, dataMetadata } from "@/data/java/catalog";
import { formatIsoDate } from "@/lib/date-format";
import { secondaryPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = secondaryPageMetadata(
  "About AnvilPilot",
  `Learn how AnvilPilot calculates Minecraft Java Edition ${siteConfig.gameVersion} anvil plans and labels exact and heuristic results.`,
  "/about",
  true,
);

export default function AboutPage() {
  return (
    <article className="prose-page about-page page-width">
      <header className="about-hero">
        <div>
          <span className="section-kicker">ABOUT THE WORKBENCH</span>
          <h1>About AnvilPilot</h1>
          <p className="page-lede">
            {siteConfig.name} helps you choose enchantments, check table odds and plan the
            order of your anvil moves in Minecraft {siteConfig.edition} {siteConfig.gameVersion}.
          </p>
          <Link className="hero-primary-action" href="/#calculator"><AnvilIcon size={21} />Open the calculator <ArrowRightIcon className="button-trailing-icon" size={18} /></Link>
        </div>
        <div className="about-brand-card" aria-hidden="true">
          <span className="about-brand-rune"><BrandMark size={154} /></span>
          <span>PLAN / COMBINE / PRESERVE</span>
        </div>
      </header>
      <dl className="about-facts">
        <div><dt>Ruleset</dt><dd>Java Edition {siteConfig.gameVersion}</dd></div>
        <div><dt>Coverage</dt><dd>{items.length} item groups</dd></div>
        <div><dt>Catalog</dt><dd>{enchantments.length} enchantments</dd></div>
        <div><dt>Calculator</dt><dd>Runs locally</dd></div>
      </dl>
      <section className="about-capabilities" aria-labelledby="about-capabilities-title">
        <div className="about-section-heading">
          <div><span className="section-kicker">CAPABILITY LEDGER</span><h2 id="about-capabilities-title">What AnvilPilot does</h2></div>
          <p>Start with fresh books or the gear you already have. Each plan shows which item goes in each slot and how many levels the step costs.</p>
        </div>
        <div className="capability-grid">
          <article className="capability-card tone-emerald">
            <span className="capability-icon"><SparkIcon size={28} /></span>
            <h3>Quick Plan</h3>
            <p>Choose an item and wanted enchantments. The planner assumes fresh, single-enchantment books.</p>
          </article>
          <article className="capability-card tone-amethyst">
            <span className="capability-icon"><InventoryCrateIcon size={30} /></span>
            <h3>Inventory Plan</h3>
            <p>Enter existing gear, mixed books, and the real prior-work count carried by every material.</p>
          </article>
          <article className="capability-card tone-emerald">
            <span className="capability-icon"><CheckIcon size={27} /></span>
            <h3>Exact Optimal</h3>
            <p>For up to eight sacrifices, a complete search proves no plan ranks better under the chosen objective.</p>
          </article>
          <article className="capability-card tone-cyan">
            <span className="capability-icon"><GemIcon size={29} /></span>
            <h3>Best Found</h3>
            <p>For nine to 32 sacrifices, a deterministic bounded search returns its best result without claiming proof.</p>
          </article>
          <article className="capability-card tone-amber">
            <span className="capability-icon"><ToolIcon size={30} /></span>
            <h3>Java Edition {siteConfig.gameVersion}</h3>
            <p>New plans use this version. Existing Java 26.2, 26.3 and 26.4 links and drafts keep their original ruleset.</p>
          </article>
          <article className="capability-card tone-cyan">
            <span className="capability-icon"><CompassIcon size={29} /></span>
            <h3>Enchanting table</h3>
            <p>Check <Link href="/minecraft-enchanting-table-calculator">enchanting odds</Link> for your item, shelves and slot, then take your actual roll to Inventory Plan.</p>
          </article>
          <article className="capability-card tone-emerald">
            <span className="capability-icon"><AnvilIcon size={30} /></span>
            <h3>Anvil challenge</h3>
            <p><Link href="/minecraft-anvil-challenge">Play a challenge</Link> or send a friend your own set of books. Posting a score sends the round for verification. See <Link href="/privacy">Privacy</Link> for details.</p>
          </article>
          <article className="capability-card tone-amethyst">
            <span className="capability-icon"><EnchantedBookIcon size={30} /></span>
            <h3>Guides</h3>
            <p>Browse the <Link href="/minecraft-enchantments">enchantment catalog</Link> or check why the anvil says <Link href="/minecraft-anvil-too-expensive">Too Expensive</Link>.</p>
          </article>
        </div>
      </section>
      <div className="about-evidence-grid">
        <section>
          <span className="story-index">SOURCE / VERSION</span>
          <h2>Sources and version</h2>
          <p>
            The current data was verified on {formatIsoDate(dataMetadata.verifiedAt)} for Java Edition
            {" "}{dataMetadata.gameVersion}. The solver&apos;s exhaustive merge-tree approach
            references the MIT-licensed iamcal/enchant-order project at commit{" "}
            <code>{dataMetadata.upstreamCommit}</code>. See the <Link href="/licenses">license page</Link> for attribution.
          </p>
          <p>We checked Mojang’s version metadata and official client files for Java {dataMetadata.gameVersion}. We compared enchantment costs, item and compatibility tags, and anvil logic across supported releases. Our checks used the client files and automated tests. We did not test these combinations in a live game.</p>
        </section>
        <section>
          <span className="story-index">INDEPENDENT TOOL</span>
          <h2>Independence</h2>
          <p>
            AnvilPilot is not an official Minecraft product and is not approved by or
            associated with Mojang or Microsoft. Minecraft is used only to identify the
            game whose publicly observable mechanics this tool models.
          </p>
        </section>
      </div>
    </article>
  );
}
