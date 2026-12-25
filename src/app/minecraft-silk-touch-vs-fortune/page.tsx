import type { Metadata } from "next";
import Link from "next/link";
import { GuideLinks } from "@/components/guide-links";
import { GuideShot } from "@/components/guide-shot";
import { ArrowRightIcon, GemIcon } from "@/components/icons";
import { MiningGuidePresets } from "@/components/mining-guide-presets";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { miningGuideMetadata, miningGuideStructuredData, silkTouchGuide } from "@/content/mining-guides";
import { DropSelector } from "@/features/mining/drop-selector";
import { drops } from "@/features/mining/drops";
import styles from "@/features/mining/mining.module.css";
import { formatIsoDate } from "@/lib/date-format";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = miningGuideMetadata(silkTouchGuide);

type DropRow = Pick<(typeof drops)[number], "block" | "fortune">;

function DropTable({ blocks, name }: { blocks: DropRow[]; name: string }) {
  return (
    <table className={`${styles.reference} ${styles.drops}`} aria-label={name}>
      <thead>
        <tr><th scope="col">Block</th><th scope="col">Silk Touch I</th><th scope="col">Fortune III</th></tr>
      </thead>
      <tbody>
        {blocks.map(({ block, fortune }) => (
          <tr key={block}>
            <th scope="row">{block}</th>
            <td><span aria-hidden="true">Silk Touch I</span>1 {block.toLowerCase()}</td>
            <td><span aria-hidden="true">Fortune III</span>{fortune}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function SilkTouchVsFortunePage() {
  return (
    <article className={`guide-page mining-guide field-guide page-width ${styles.guide}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(miningGuideStructuredData(silkTouchGuide)).replaceAll("<", "\\u003c") }} />
      <nav className="guide-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Silk Touch vs Fortune</span>
      </nav>
      <header className="guide-header" id="quick-answer">
        <span className="guide-header-icon" aria-hidden="true"><GemIcon size={46} /></span>
        <span className="section-kicker">JAVA {siteConfig.gameVersion} · BLOCK DROPS</span>
        <h1>Minecraft Silk Touch vs Fortune</h1>
        <p className="page-lede">
          Get <strong>Fortune III first</strong> for diamonds and raw metals. Choose <strong>Silk Touch first</strong> for
          intact ore, stone or ice. You can’t put both on one Survival pickaxe.
        </p>
      </header>

      <DropSelector>
        <MiningGuidePresets source={silkTouchGuide.id} />
      </DropSelector>

      <nav className="guide-contents" aria-label="On this page">
        <a href="#quick-answer">Quick answer</a><a href="#pickaxe-plans">Choose a pickaxe</a>
        <a href="#diamond-odds">Diamond odds</a><a href="#drop-comparison">All block drops</a>
        <a href="#shovel">Shovel drops</a><a href="#two-pickaxes">Two pickaxes</a><a href="#mining-faq">FAQ</a>
      </nav>

      <section id="diamond-odds">
        <h2>How many diamonds does Fortune III give?</h2>
        <div className={styles.odds}>
          <p>
            Each ore drops <strong>1 to 4 diamonds</strong> with a long-run average of 2.2. Two of the five
            equally likely rolls give just one diamond. Bring an iron, diamond or netherite pickaxe.
          </p>
          <div className={styles.rolls} role="img" aria-label="One diamond 40%, two diamonds 20%, three diamonds 20%, four diamonds 20%">
            {[40, 20, 20, 20].map((chance, index) => (
              <span key={index}><b><GemIcon size={20} />{index + 1}</b>{chance}%</span>
            ))}
          </div>
        </div>
      </section>

      <GuideShot shot="pickaxe">
        <h2>Save the diamonds for later</h2>
        <p>
          Carry ore back with Silk Touch, place it at your base and switch to Fortune III to collect the diamonds.
          You get the same drop odds as mining it with Fortune underground. The extra pass uses time and durability.
        </p>
        <Link href="/minecraft-pickaxe-enchantments#anvil-order">Build both pickaxes <ArrowRightIcon size={17} /></Link>
      </GuideShot>

      <section id="drop-comparison">
        <h2>Silk Touch vs Fortune drop chart</h2>
        <p>
          Each row shows one block mined with a suitable pickaxe in Java {siteConfig.gameVersion}. Ranges show the lowest and highest
          drops. Some rolls skip values in between.
        </p>
        <DropTable blocks={drops.filter(({ block }) => block.endsWith(" ore"))} name="Silk Touch versus Fortune ore drops" />
        <div className="faq-list guide-faq">
          <details>
            <summary>See ice, stone, Ancient Debris and other block drops</summary>
            <DropTable blocks={drops.filter(({ block }) => !block.endsWith(" ore"))} name="Silk Touch versus Fortune block drops" />
          </details>
        </div>
        <h3>Nether gold is a close call</h3>
        <p>
          Fortune III gives an average of 8.8 gold nuggets per Nether gold ore. Silk Touch lets you smelt the intact ore
          for a guaranteed ingot worth nine nuggets. If you have fuel, smelting has a small edge.
        </p>
      </section>

      <section id="shovel">
        <h2>Silk Touch or Fortune on a shovel?</h2>
        <p>
          Choose <strong>Silk Touch</strong> for paths and landscaping. Choose <strong>Fortune III</strong> to
          get flint from every gravel block. A plain shovel already gives four clay balls per clay block.
        </p>
        <DropTable name="Shovel drops in Java Survival" blocks={[
          { block: "Gravel", fortune: "1 flint" },
          { block: "Grass block", fortune: "1 dirt" },
          { block: "Clay block", fortune: "4 clay balls" },
        ]} />
      </section>

      <section id="two-pickaxes">
        <h2>Is a second pickaxe worth it?</h2>
        <p>
          Take both if you want to collect ice and mine diamonds on the same trip. For a <Link href="/minecraft-packed-ice-bricks#tree-base">9 × 9 ice brick base</Link>,
          mine 81 packed ice with Silk Touch and cut each block into one brick. Fortune gives no ice at all.
          For Ancient Debris and obsidian, either build drops one block with a diamond or netherite pickaxe.
        </p>
        <p>
          If you do both jobs, keep the picks in different hotbar slots. Add Efficiency V, Unbreaking III and Mending I to each.
          The <Link href="/minecraft-pickaxe-enchantments">four-step pickaxe orders</Link> use separate fresh books.
          For used tools, enter the actual enchantments and anvil history in <TrackedGuideLink href="/#inventory" source={silkTouchGuide.id}>Inventory Plan</TrackedGuideLink>.
        </p>
      </section>

      <GuideShot shot="table-odds" reverse />

      <section id="mining-faq">
        <h2>Silk Touch vs Fortune FAQ</h2>
        <div className="faq-list guide-faq">
          <details>
            <summary>Can I put Silk Touch and Fortune on the same pickaxe?</summary>
            <p>No. They belong to the same exclusive set in Java Survival. Applying the second book at an anvil cannot give you both enchantments.</p>
          </details>
          <details>
            <summary>Does Fortune work on iron, gold and copper?</summary>
            <p>Yes. Mine Overworld ores with Fortune for extra raw metal before smelting. A furnace alone gives no Fortune bonus.</p>
          </details>
          <details>
            <summary>Does Fortune give more Ancient Debris?</summary>
            <p>No. A diamond or netherite pickaxe gets one Ancient Debris. Save your Fortune pickaxe for eligible ores if it is running low on durability.</p>
          </details>
          <details>
            <summary>Do you need Silk Touch for ice?</summary>
            <p>Yes. Ice, packed ice and blue ice require Silk Touch to drop as blocks. Check the pickaxe before breaking the first block.</p>
          </details>
        </div>
      </section>

      <section className="guide-sources" aria-labelledby="mining-sources">
        <h2 id="mining-sources">How we checked the drops</h2>
        <p className="guide-verification">
          Reviewed <time dateTime={silkTouchGuide.reviewedAt}>{formatIsoDate(silkTouchGuide.reviewedAt)}</time>. The drop ranges
          and probabilities come from Java client data and bonus rules. Bedrock and snapshot behavior may differ.
        </p>
        <ul>{silkTouchGuide.sources.map((source) => <li key={source}>{source}</li>)}</ul>
      </section>
      <GuideLinks current="silk-touch-vs-fortune" />
    </article>
  );
}
