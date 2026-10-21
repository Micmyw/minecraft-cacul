import type { Metadata } from "next";
import Link from "next/link";
import { GuideLinks } from "@/components/guide-links";
import { ToolIcon } from "@/components/icons";
import { MiningGuidePresets } from "@/components/mining-guide-presets";
import { freshPickaxeExamples, miningGuideMetadata, miningGuideStructuredData, pickaxeEnchantmentNotes, pickaxeGuide } from "@/content/mining-guides";
import { enchantmentById } from "@/data/java/catalog";
import { formatIsoDate } from "@/lib/date-format";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = miningGuideMetadata(pickaxeGuide);
const roman = ["", "I", "II", "III", "IV", "V"];

export default function PickaxeEnchantmentsPage() {
  return (
    <article className="guide-page mining-guide page-width">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(miningGuideStructuredData(pickaxeGuide)).replaceAll("<", "\\u003c") }} />
      <nav className="guide-breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Pickaxe Enchantments</span></nav>
      <header className="guide-header">
        <span className="guide-header-icon" aria-hidden="true"><ToolIcon size={46} /></span>
        <span className="section-kicker">PICKAXE BUILD GUIDE</span>
        <h1>Best Minecraft Pickaxe Enchantments</h1>
        <p className="page-lede">Choose a four-enchantment mining build, check the maximum levels, and plan the anvil order around the books you actually own.</p>
        <p className="guide-verification">Reviewed <time dateTime={pickaxeGuide.reviewedAt}>{formatIsoDate(pickaxeGuide.reviewedAt)}</time> · Java 26.3 enchantment and anvil rules</p>
      </header>

      <nav className="guide-contents" aria-label="On this page"><a href="#recommended-builds">Best builds</a><a href="#enchantment-levels">Levels and costs</a><a href="#anvil-order">Anvil order</a><a href="#existing-items">Existing items</a><a href="#pickaxe-faq">FAQ</a></nav>

      <section id="recommended-builds" className="guide-callout" aria-labelledby="build-heading">
        <h2 id="build-heading">The best build depends on what you collect</h2>
        <p>For a long-term resource pickaxe, use <strong>Efficiency V + Fortune III + Unbreaking III + Mending I</strong>. For collecting blocks, use <strong>Efficiency V + Silk Touch I + Unbreaking III + Mending I</strong>.</p>
        <p>Each build has four enchantments. Fortune and Silk Touch are alternatives: they cannot coexist on a normal Survival pickaxe. The other three support either role, so you do not need to trade away mining speed or durability to choose one.</p>
        <MiningGuidePresets source="pickaxe_enchantments" />
        <p>Both buttons load the existing calculator with a fresh pickaxe and four separate, fresh books at the displayed levels. They are starting points; calculate again if your inventory differs.</p>
      </section>

      <section id="enchantment-levels">
        <h2>Maximum levels and what each enchantment does</h2>
        <p>The five choices below cover the two builds. The last column is the enchantment charge for applying one fresh maximum-level book to a fresh, compatible pickaxe. It is not the final cost of assembling a whole build.</p>
        <div className="guide-table-scroll" role="region" aria-label="Scrollable pickaxe enchantment levels and costs" tabIndex={0}>
          <table aria-label="Pickaxe enchantment maximum levels and fresh-book costs">
            <thead><tr><th scope="col">Enchantment</th><th scope="col">Maximum</th><th scope="col">Use</th><th scope="col">Fresh book → fresh tool</th></tr></thead>
            <tbody>{pickaxeEnchantmentNotes.map((note) => {
              const definition = enchantmentById.get(note.id);
              if (!definition) throw new Error(`Missing pickaxe enchantment ${note.id}.`);
              return <tr key={note.id}><th scope="row">{definition.name}</th><td>{roman[definition.maxLevel]}</td><td><strong>{note.role}.</strong> {note.detail}</td><td>{definition.bookCost * definition.maxLevel} levels</td></tr>;
            })}</tbody>
          </table>
        </div>
        <p>Fortune III increases eligible resource drops; it does not guarantee the maximum result from every block. Silk Touch preserves supported blocks such as ore, Stone, and ice. Use the <Link className="inline-link" href="/minecraft-silk-touch-vs-fortune">Silk Touch vs Fortune drop comparison</Link> to choose for a specific mining task.</p>
        <h3>Set priorities if your books are limited</h3>
        <p>Decide the drop enchantment first: an ice-collection trip needs Silk Touch, while a resource-mining trip benefits from Fortune. Add Efficiency for mining speed and Unbreaking for durability as your books allow. Mending becomes useful when you have a reliable source of experience to repair the tool.</p>
        <p>Mending is not offered by the standard enchanting table in the verified Java data. Getting the right books is a separate task from combining them; the calculator does not include their acquisition cost.</p>
        <p className="guide-warning">Enchantments do not upgrade the pickaxe material. Efficiency and Silk Touch will not make a gold pickaxe collect diamond ore. Pick the required tool tier before choosing the enchantments.</p>
      </section>

      <section id="anvil-order">
        <h2>A worked anvil order with fresh books</h2>
        <p>These examples start with an unenchanted pickaxe and four separate maximum-level books. Every input has prior work 0. The solver uses <strong>Least Total Levels</strong> and finds an Exact Optimal order for these inputs. It does not include a rename, a durability repair, or the work needed to create the books.</p>
        <p>Keep the left and right slots as shown. Combining the Unbreaking III book on the left with Mending I on the right costs 2 levels here; reversing books can change an anvil charge.</p>
        {freshPickaxeExamples.map((example) => {
          const label = example.presetId === "fortune_pickaxe" ? "Fortune" : "Silk Touch";
          return <div key={example.presetId}>
            <h3>{label} pickaxe: {example.totalLevels} levels across four operations</h3>
            <div className="guide-table-scroll" role="region" aria-label={`Scrollable ${label} pickaxe anvil order`} tabIndex={0}>
              <table aria-label={`${label} pickaxe fresh-book anvil order`}>
                <thead><tr><th scope="col">Step</th><th scope="col">Left slot</th><th scope="col">Right slot</th><th scope="col">Result</th><th scope="col">Cost</th></tr></thead>
                <tbody>{example.steps.map((step, index) => <tr key={index}><th scope="row">{index + 1}</th><td>{step.left}</td><td>{step.right}</td><td>{step.result}</td><td>{step.cost} levels</td></tr>)}</tbody>
              </table>
            </div>
            <p>The highest single operation is <strong>{example.highestStepCost} levels</strong>. The completed pickaxe has prior-work count {example.finalPriorWork}, corresponding to a 7-level prior-work penalty on a later anvil operation, before other charges.</p>
          </div>;
        })}
        <p><strong>23 and 21 are sums of anvil level charges, not XP points.</strong> Experience points required per level vary with your current level. These totals do not tell you the exact number of experience orbs to collect or promise the same experience-point cost for every player.</p>
        <p>There may be several orders with the same best total. Use the calculator&apos;s full result when working from your own inventory rather than assuming this one printed order fits every set of books.</p>
      </section>

      <section id="existing-items">
        <h2>Already enchanted or repaired? Enter the actual inventory</h2>
        <p>A book can have the right visible level and still have prior work. For example, an Efficiency V book made by combining two Efficiency IV books is not a fresh Efficiency V book. Repaired pickaxes, combined books, and books carrying multiple enchantments can all need a different order.</p>
        <ol className="guide-checklist numbered">
          <li>Switch to Inventory Plan and enter the enchantments already on the pickaxe.</li>
          <li>Enter each book you own separately, keeping multiple enchantments together when they are on one book.</li>
          <li>Set the prior-work count for the pickaxe and each book from their actual anvil history. A fresh input is 0; a fresh pair combined once produces 1.</li>
          <li>Calculate before spending levels, and compare the predicted slot contents and cost with the anvil preview before taking the result.</li>
        </ol>
        <h3>The 39 / 40 limit applies to one operation</h3>
        <p>For these Survival enchantment-combining plans, a step costing 39 levels is allowed; a step costing 40 or more is Too Expensive. A plan can total more than 39 levels across several legal operations. More levels in your experience bar do not remove a blocked Survival step.</p>
        <p>Prior-work penalties grow as 0, 1, 3, 7, 15, 31, and so on. The resulting work count follows the more-worked input, then increases by one. A heavily worked book can therefore change the future cost even when its visible enchantment looks identical to a fresh book.</p>
        <p>Use the <Link className="inline-link" href="/minecraft-prior-work-penalty">prior-work penalty guide</Link> to understand the history, or the <Link className="inline-link" href="/minecraft-anvil-too-expensive">Too Expensive guide</Link> if the preview is blocked. Replacing an anvil does not clear the history stored on your items.</p>
      </section>

      <section id="pickaxe-faq">
        <h2>Pickaxe enchantments FAQ</h2>
        <div className="faq-list guide-faq">
          <details><summary>How many useful enchantments can go on one pickaxe?</summary><p>The two recommended builds each use four: Efficiency, Unbreaking, Mending, and either Fortune or Silk Touch. The five entries in the table are not one compatible five-enchantment build.</p></details>
          <details><summary>Can I have Mending and Unbreaking together?</summary><p>Yes. Both are compatible with these pickaxe builds. Unbreaking reduces durability consumption; Mending repairs damage using collected experience orbs while you hold the tool. Neither replaces the other&apos;s role.</p></details>
          <details><summary>Should I put all the enchantments on one book first?</summary><p>Do not assume that is cheapest. Book direction and prior work matter. The fresh-book examples combine only Unbreaking and Mending into one book, while the other two books are applied separately. Calculate your actual inputs before making a large combined book.</p></details>
          <details><summary>Why is my anvil showing a higher cost?</summary><p>Check the exact enchantments, levels, left and right slots, and prior work on both inputs. The examples exclude damage repair and renaming. A maximum-level book made from lower-level books already has work history and can cost more.</p></details>
          <details><summary>Do 23 total levels mean I need exactly 23 XP?</summary><p>No. The total adds four anvil level charges. Levels and experience points are different quantities, and the experience points behind a level depend on your current level. Follow each step&apos;s requirement rather than treating the sum as an XP-point bill.</p></details>
          <details><summary>Are these orders verified for Bedrock or snapshots?</summary><p>No. These costs use the calculator&apos;s supported Java rules, defaulting to Java 26.3 with 26.2 compatibility. Bedrock costs and snapshot changes were not independently checked for this guide; no game client was run.</p></details>
        </div>
      </section>

      <section className="guide-sources" aria-labelledby="pickaxe-sources">
        <h2 id="pickaxe-sources">Sources and calculation scope</h2>
        <p>Reviewed {formatIsoDate(pickaxeGuide.reviewedAt)}. Maximum levels, anvil multipliers, compatibility, and enchantment-table eligibility were checked against checksum-verified official Java 26.3 data. The worked orders are reproduced by the local solver tests under Java Edition {siteConfig.gameVersion}; they are not in-game or Bedrock test results.</p>
        <ul>{pickaxeGuide.sources.map(({ label, href }) => <li key={href}><a className="inline-link" href={href}>{label}</a></li>)}</ul>
      </section>
      <GuideLinks current="pickaxe-enchantments" />
    </article>
  );
}
