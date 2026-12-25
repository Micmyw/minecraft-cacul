import type { Metadata } from "next";
import Link from "next/link";
import { GuideLinks } from "@/components/guide-links";
import { GuideShot } from "@/components/guide-shot";
import { ArrowRightIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { MiningGuidePresets } from "@/components/mining-guide-presets";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { freshPickaxeExamples, miningGuideMetadata, miningGuideStructuredData, pickaxeEnchantmentNotes, pickaxeGuide } from "@/content/mining-guides";
import { enchantmentById } from "@/data/java/catalog";
import { PickaxeOrder } from "@/features/mining/pickaxe-order";
import styles from "@/features/mining/mining.module.css";
import { formatIsoDate } from "@/lib/date-format";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = miningGuideMetadata(pickaxeGuide);
const roman = ["", "I", "II", "III", "IV", "V"];

export default function PickaxeEnchantmentsPage() {
  return (
    <article className={`guide-page mining-guide field-guide page-width ${styles.guide}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(miningGuideStructuredData(pickaxeGuide)).replaceAll("<", "\\u003c") }} />
      <nav className="guide-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Pickaxe Enchantments</span>
      </nav>
      <header className="guide-header">
        <span className="guide-header-icon" aria-hidden="true"><GearPixel itemId="pickaxe" size={50} /></span>
        <span className="section-kicker">JAVA {siteConfig.gameVersion} · PICKAXE BUILDS</span>
        <h1>Best Minecraft Pickaxe Enchantments</h1>
        <p className="page-lede">
          A pickaxe has <a href="#enchantment-levels">6 possible enchantments</a>. Use <strong>4</strong> together.
          Pair Efficiency V, Unbreaking III and Mending I with Fortune III or Silk Touch I.
          The <strong>maximum is 5</strong> with Curse of Vanishing.
        </p>
      </header>

      <PickaxeOrder examples={freshPickaxeExamples}>
        <MiningGuidePresets source={pickaxeGuide.id} />
      </PickaxeOrder>

      <nav className="guide-contents" aria-label="On this page">
        <a href="#recommended-builds">Best builds</a><a href="#anvil-order">Anvil order</a>
        <a href="#enchantment-levels">How many fit?</a><a href="#existing-items">Used gear</a><a href="#pickaxe-faq">FAQ</a>
      </nav>

      <GuideShot shot="fortune-result">
        <h2>Four books for 23 levels</h2>
        <p>
          Follow the slots in order. At step 2, put Unbreaking III on the left and Mending I on the right.
          You pay 2 levels for the combined book. Reverse them and the cost rises to 3.
        </p>
        <p>
          The four charges add up to 23 levels for Fortune or 21 for Silk Touch. The largest single payment is
          8 or 7 levels respectively. You can earn more XP between steps.
        </p>
        <a href="#anvil-order">Check off each step <ArrowRightIcon size={17} /></a>
      </GuideShot>

      <section id="enchantment-levels">
        <h2>How many enchantments can a pickaxe have?</h2>
        <p>
          Six enchantments apply to a pickaxe in Java Survival. Fortune and Silk Touch conflict, so the maximum
          on one tool is <strong>five including Curse of Vanishing</strong>. The four useful ones work on both
          diamond and netherite pickaxes.
        </p>
        <table className={styles.reference} aria-label="Pickaxe enchantment maximum levels and fresh-book costs">
          <thead>
            <tr><th scope="col">Max enchantment</th><th scope="col">What it does</th><th scope="col">Book cost</th></tr>
          </thead>
          <tbody>
            {pickaxeEnchantmentNotes.map((note) => {
              const definition = enchantmentById.get(note.id);
              if (!definition) throw new Error(`Missing pickaxe enchantment ${note.id}.`);
              const cost = definition.bookCost * definition.maxLevel;
              return (
                <tr key={note.id} className={note.id === "vanishing_curse" ? styles.curse : undefined}>
                  <th scope="row">{definition.name} {roman[definition.maxLevel]}</th>
                  <td>{note.detail}</td>
                  <td>{cost} {cost === 1 ? "level" : "levels"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p>
          Each price covers one fresh max-level book applied to a fresh tool. Anvil history changes the next charge.
          If you can afford just one rare book, <Link href="/minecraft-silk-touch-vs-fortune">compare drops for your next mining trip</Link>.
        </p>
      </section>

      <section id="existing-items">
        <h2>Already enchanted or repaired?</h2>
        <p>
          If you just rolled Fortune III at the <Link href="/minecraft-enchanting-table-calculator#item=pickaxe&material=diamond&shelves=15&slot=3">enchanting table</Link>,
          keep it. The roll adds no anvil history. Skip the Fortune book and check which other enchantments came with the roll.
        </p>
        <p>
          Two fresh Efficiency IV books make an Efficiency V book with one prior anvil use. Applying that book to a
          fresh pickaxe costs <strong>6 levels</strong>. A fresh Efficiency V book costs <strong>5</strong>.
        </p>
        <ol className="guide-checklist numbered">
          <li>Open <TrackedGuideLink href="/#inventory" source={pickaxeGuide.id}>Inventory Plan</TrackedGuideLink> and enter what the pickaxe already has.</li>
          <li>Keep enchantments from the same book together. Set each item’s prior work, starting at 0 for fresh gear.</li>
          <li>Calculate the order. Match each pair of slots and its cost to your in-game preview before taking the result.</li>
        </ol>
        <p>
          Both four-step builds finish with prior work 3, adding a <Link href="/minecraft-prior-work-penalty">7-level penalty</Link> to the
          next combine. In Survival, a 39-level operation is legal. A single combine costing 40 or more triggers <Link href="/minecraft-anvil-too-expensive">Too Expensive</Link>.
        </p>
      </section>

      <GuideShot shot="challenge" reverse />

      <section id="pickaxe-faq">
        <h2>Pickaxe enchantments FAQ</h2>
        <div className="faq-list guide-faq">
          <details>
            <summary>What should I enchant first on a diamond pickaxe?</summary>
            <p>For the four fresh books above, apply Fortune III first on the resource build. Start with Efficiency V on the Silk Touch build. If your gear has anvil history, recalculate with your own inputs.</p>
          </details>
          <details>
            <summary>Can I have Mending and Unbreaking together?</summary>
            <p>Yes. Unbreaking reduces wear and Mending spends collected XP orbs on repairs while you hold the tool. Mending is a treasure enchantment, so a standard enchanting table cannot offer it.</p>
          </details>
          <details>
            <summary>Should I put all four enchantments on one book first?</summary>
            <p>The cheapest orders shown here pair only Unbreaking and Mending. Building one large book adds work history and can raise the transfer cost.</p>
          </details>
          <details>
            <summary>Do 23 total levels mean exactly 23 XP points?</summary>
            <p>No. The total adds four anvil charges measured in levels. The experience points required for each level depend on your current level.</p>
          </details>
        </div>
      </section>

      <section className="guide-sources" aria-labelledby="pickaxe-sources">
        <h2 id="pickaxe-sources">How we checked the costs</h2>
        <p className="guide-verification">
          Reviewed <time dateTime={pickaxeGuide.reviewedAt}>{formatIsoDate(pickaxeGuide.reviewedAt)}</time>. The solver reproduces both orders
          using Java rules with zero prior work, no rename and no damage repair. These checks cover Java data and calculated costs only.
        </p>
        <ul>{pickaxeGuide.sources.map((source) => <li key={source}>{source}</li>)}</ul>
      </section>
      <GuideLinks current="pickaxe-enchantments" />
    </article>
  );
}
