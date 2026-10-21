import type { Metadata } from "next";
import Link from "next/link";
import { GuideLinks } from "@/components/guide-links";
import { ToolIcon } from "@/components/icons";
import { MiningGuidePresets } from "@/components/mining-guide-presets";
import { miningDropComparison, miningGuideMetadata, miningGuideSources, miningGuideStructuredData, silkTouchGuide } from "@/content/mining-guides";
import { formatIsoDate } from "@/lib/date-format";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = miningGuideMetadata(silkTouchGuide);

export default function SilkTouchVsFortunePage() {
  return (
    <article className="guide-page mining-guide page-width">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(miningGuideStructuredData(silkTouchGuide)).replaceAll("<", "\\u003c") }} />
      <nav className="guide-breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Silk Touch vs Fortune</span></nav>
      <header className="guide-header">
        <span className="guide-header-icon" aria-hidden="true"><ToolIcon size={46} /></span>
        <span className="section-kicker">MINING FIELD GUIDE</span>
        <h1>Minecraft Silk Touch vs Fortune</h1>
        <p className="page-lede">Keep the block or collect its resources: choose the right pickaxe before you break the ore, stone, or ice you came to gather.</p>
        <p className="guide-verification">Reviewed <time dateTime={silkTouchGuide.reviewedAt}>{formatIsoDate(silkTouchGuide.reviewedAt)}</time> · Java 26.3 block data</p>
      </header>

      <nav className="guide-contents" aria-label="On this page"><a href="#quick-answer">Quick answer</a><a href="#drop-comparison">Block drops</a><a href="#two-pickaxes">Why two pickaxes?</a><a href="#pickaxe-plans">Load a build</a><a href="#mining-faq">FAQ</a></nav>

      <section id="quick-answer" className="guide-callout" aria-labelledby="choice-heading">
        <h2 id="choice-heading">Silk Touch or Fortune?</h2>
        <p><strong>Use Fortune III when you want more eligible resources. Use Silk Touch I when you want to collect the block itself.</strong> Fortune is the resource choice for diamond ore; Silk Touch keeps the ore block and is required to collect Ice, Packed Ice, and Blue Ice.</p>
        <p>You cannot combine Fortune and Silk Touch on one normal Survival pickaxe. Both can share a tool with Efficiency V, Unbreaking III, and Mending I. If you regularly mine resources and collect building blocks, keep one pickaxe for each job.</p>
        <p>If you can only afford one today, choose by your next task: Fortune for resource mining, Silk Touch for a project that needs preserved blocks. A second tool also costs materials and another set of books.</p>
      </section>

      <section id="drop-comparison">
        <h2>What changes when you mine each block?</h2>
        <p>This comparison uses the official Java 26.3 loot tables. It assumes you mine normally with a suitable pickaxe and the required tool tier; an enchantment does not let an unsuitable tool collect a block.</p>
        <div className="guide-table-scroll" role="region" aria-label="Scrollable Silk Touch and Fortune block comparison" tabIndex={0}>
          <table aria-label="Silk Touch versus Fortune block drops">
            <thead><tr><th scope="col">Block</th><th scope="col">Silk Touch</th><th scope="col">Fortune</th><th scope="col">Choose for your task</th></tr></thead>
            <tbody>{miningDropComparison.map((row) => <tr key={row.block}><th scope="row">{row.block}</th><td>{row.silk}</td><td>{row.fortune}</td><td>{row.use}</td></tr>)}</tbody>
          </table>
        </div>
        <h3>Fortune does not mean a guaranteed multiplier</h3>
        <p>Fortune applies the rule in each eligible block&apos;s loot table. Diamond ore can still drop a single diamond with Fortune III: it does not guarantee three diamonds per ore. Redstone uses a different bonus rule from diamond ore, so one fixed multiplier would also misdescribe the other ores.</p>
        <p>Mojang&apos;s <a className="inline-link" href={miningGuideSources.diamond}>Diamond Ore article</a> describes the extra diamonds as a chance. The version-specific comparison above comes from current Java client data; the older article&apos;s mining-height advice is not used here.</p>
        <h3>Smelting is a separate step</h3>
        <p>Fortune affects eligible drops when you break the ore. It does not apply a later bonus inside a furnace. If you preserve iron, gold, or copper ore with Silk Touch and want Fortune&apos;s raw-metal drops, place that ore and mine it with Fortune before smelting the raw material.</p>
        <p className="guide-warning">Ancient Debris is an exception to the idea that every valuable underground block needs Fortune. It drops one Ancient Debris without a Fortune bonus. Bring a diamond or netherite pickaxe; Silk Touch does not remove that tool requirement.</p>
      </section>

      <section id="two-pickaxes">
        <h2>Why keep two pickaxes?</h2>
        <div className="guide-comparison">
          <article><h3>Fortune: process resources</h3><p>Break ores when you want the coal, gems, dust, quartz, or raw metals now. Efficiency handles mining speed, while Unbreaking and Mending help maintain the tool. Fortune itself changes eligible drops rather than making mining faster.</p></article>
          <article><h3>Silk Touch: collect blocks</h3><p>Bring back ore blocks, Stone, Deepslate, or ice for storage and building. You can place preserved ore later and use a separate Fortune pickaxe when you need its resources. The second mining pass uses time and durability.</p></article>
        </div>
        <h3>Can you add one enchantment over the other?</h3>
        <p>Not as a normal Survival upgrade. Fortune and Silk Touch belong to the same exclusive enchantment set in Java 26.3. Applying a conflicting book does not turn one tool into a combined Fortune-and-Silk-Touch build. Start a second tool instead of spending books on an incompatible plan.</p>
        <h3>A practical trip checklist</h3>
        <ol className="guide-checklist numbered">
          <li>Check the block you need: its resource item, its intact block, or a specific building material.</li>
          <li>Choose the correct tool tier first. A gold pickaxe with Fortune is still unsuitable for diamond ore.</li>
          <li>Keep the two tools easy to distinguish in your hotbar and check the enchantment before breaking valuable ore or ice.</li>
          <li>If carrying Silk Touch ore home, place only the ore you intend to process, then swap to Fortune before mining it again.</li>
          <li>Watch durability. Mending needs collected experience orbs; Silk Touch itself sets mined-block experience to zero in the verified Java data.</li>
        </ol>
        <p>For the newer ice decoration family, read the <Link className="inline-link" href="/minecraft-packed-ice-bricks">Packed Ice Bricks guide</Link>. Its snapshot and preview availability has a separate scope from this stable-version comparison.</p>
      </section>

      <section id="pickaxe-plans">
        <h2>Load the pickaxe for your next task</h2>
        <p>These two existing presets each select four compatible enchantments. Load one to calculate its anvil order, then return for the other tool if you need both. For a full explanation of levels and book costs, see <Link className="inline-link" href="/minecraft-pickaxe-enchantments">best pickaxe enchantments and anvil order</Link>.</p>
        <MiningGuidePresets source="silk_touch_vs_fortune" />
        <p>The presets start with a fresh pickaxe and four separate, fresh books at the selected levels. If a book was made by combining lower levels, or your pickaxe has already been worked, enter those actual items in Inventory Plan before calculating.</p>
        <p className="guide-warning">Calculator coverage: Java Edition {siteConfig.gameVersion}, with Java 26.2 compatibility. The drops and conflicts here were checked in Java 26.3. Bedrock costs and snapshot behavior were not independently verified for this guide.</p>
      </section>

      <section id="mining-faq">
        <h2>Silk Touch vs Fortune FAQ</h2>
        <div className="faq-list guide-faq">
          <details><summary>Which is better for diamonds?</summary><p>Fortune is the resource choice if you want diamonds from the ore. Silk Touch is useful if you want the ore block itself or plan to bring it home and process it with Fortune later. Fortune III can still produce a single diamond from an individual ore.</p></details>
          <details><summary>Can a pickaxe have Silk Touch and Fortune together?</summary><p>Not through ordinary Survival enchanting or anvil combinations. The verified Java 26.3 exclusive-set tag contains both enchantments. Use separate pickaxes; commands or modified game rules fall outside these plans.</p></details>
          <details><summary>Does Fortune work on iron and gold?</summary><p>Yes, on the raw-material drops from iron and gold ore in Java 26.3. Copper ore also has a Fortune bonus. Silk Touch instead drops the ore block; smelting does not apply Fortune.</p></details>
          <details><summary>Does Fortune help collect ice?</summary><p>No. Ice, Packed Ice, and Blue Ice require Silk Touch for their block drop in the verified Java loot tables. Fortune cannot substitute for that requirement.</p></details>
          <details><summary>Does Fortune give more Ancient Debris?</summary><p>No. Its Java 26.3 loot table drops one Ancient Debris and has no Fortune bonus. Either pickaxe build can collect it if the tool is diamond or netherite.</p></details>
          <details><summary>Can I use these exact anvil costs on Bedrock?</summary><p>The calculator and the worked examples use Java rules. The broad choice between resources and intact blocks is useful context, but this page does not independently certify Bedrock loot tables or anvil costs. Check the edition you play before spending levels.</p></details>
        </div>
      </section>

      <section className="guide-sources" aria-labelledby="mining-sources">
        <h2 id="mining-sources">Sources and scope</h2>
        <p>Reviewed {formatIsoDate(silkTouchGuide.reviewedAt)}. The block table, maximum levels, and incompatibility were checked against Mojang&apos;s Java 26.3 client data after SHA-1 verification. The official articles explain the Fortune chance and Silk Touch collection use case. No game client or Bedrock build was run for these checks.</p>
        <ul>{silkTouchGuide.sources.map(({ label, href }) => <li key={href}><a className="inline-link" href={href}>{label}</a></li>)}</ul>
      </section>
      <GuideLinks current="silk-touch-vs-fortune" />
    </article>
  );
}
