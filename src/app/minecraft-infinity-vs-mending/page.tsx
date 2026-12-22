import Link from "next/link";
import { GuideShot } from "@/components/guide-shot";
import { GearPixel } from "@/components/icons/gear-pixel";
import { siteConfig } from "@/lib/site-config";
import { AnvilOrder } from "@/features/gear-guides/anvil-order";
import { ArrowPlanner } from "@/features/gear-guides/arrow-planner";
import { makeGearPlan } from "@/features/gear-guides/gear-plans";
import { gearMetadata, GuideTrail, RulesNote } from "@/features/gear-guides/guide-info";
import styles from "@/features/gear-guides/gear.module.css";

const guide = {
  title: "Infinity vs Mending on a Minecraft Bow – Which Is Better?",
  description: "Compare Infinity and Mending bows in Java. Count how many arrows to pack, see which shots consume ammo and follow either five-book anvil order.",
  path: "/minecraft-infinity-vs-mending",
  label: "Infinity vs Mending",
};
export const metadata = gearMetadata(guide);

export default async function InfinityVsMendingPage() {
  const [infinity, mending] = await Promise.all([makeGearPlan("infinity_bow"), makeGearPlan("mending_bow")]);
  return (
    <article className="guide-page field-guide page-width">
      <GuideTrail guide={guide} />
      <header className="guide-header">
        <span className="guide-header-icon"><GearPixel itemId="bow" /></span>
        <span className="section-kicker">JAVA {siteConfig.gameVersion} · ARCHERY</span>
        <h1>Infinity vs Mending on a Minecraft Bow</h1>
        <p className="page-lede">
          You can’t put Infinity and Mending on the same bow in vanilla Survival.
          Choose Infinity for long trips with normal arrows. Choose Mending if you have
          an arrow supply or use tipped and spectral arrows. <a href="#anvil-order">See both anvil orders</a>.
        </p>
      </header>

      <ArrowPlanner />
      <section>
        <h2>Which bow fits your world?</h2>
        <div className={styles.notes}>
          <div><h3>Exploring with one arrow</h3>
            <p>Carry at least one normal arrow to fire normal shots with Infinity. You can keep using
              that arrow, but shooting still wears out the bow. Keep a spare for a long expedition.</p></div>
          <div><h3>Using a skeleton farm</h3>
            <p>When you already have a steady supply of arrows, Mending helps you keep the same bow.
              Hold it in either hand as you collect XP orbs. Each XP point spent on it repairs two durability points.</p></div>
          <div><h3>Shooting special arrows</h3>
            <p>Every tipped or spectral shot consumes an arrow with either build. If you save
              those arrows for a boss fight, switch back to normal arrows between fights.</p></div>
        </div>
      </section>

      <AnvilOrder title="Best bow enchantment order" source="infinity_vs_mending"
        choices={[
          { name: "Infinity", purpose: "Reuse a normal arrow", full: infinity },
          { name: "Mending", purpose: "Repair with XP orbs", full: mending },
        ]} />
      <section>
        <h2>Can I put Unbreaking on an Infinity bow?</h2>
        <p>Yes. Both builds include Unbreaking III for durability, Power V for damage, Punch II
          to push enemies back and Flame to ignite targets. Infinity and Mending are the only
          conflicting pair in this list.</p>
        <p>With fresh books, the Mending bow costs {mending.total} levels and peaks at {mending.peak}.
          Infinity adds {infinity.total - mending.total} levels to the total. Its most expensive step
          costs {infinity.peak} levels. Switch the checklist to see why the book pairs change.</p>
        <p>Try both puzzles with the same four supporting books.
          {" "}<Link className="inline-link" href="/minecraft-anvil-challenge#infinity_bow">Play Infinity</Link> or
          {" "}<Link className="inline-link" href="/minecraft-anvil-challenge#mending_bow">play Mending</Link>.</p>
      </section>
      <GuideShot shot="bow-inventory" reverse>
        <h2>Already have Power IV?</h2>
        <p>In Inventory Plan, choose Bow and put Power IV on the target. Add a separate Power IV book
          for the upgrade to V. Enter earlier repairs on the bow and earlier combines on the book.
          Both affect the price.</p>
        <Link href="/minecraft-prior-work-penalty">Check an item’s prior work →</Link>
      </GuideShot>
      <section>
        <h2>How do I switch from Infinity to Mending?</h2>
        <p>Adding a Mending book to an Infinity bow won’t replace Infinity. Keep the original bow
          and start a second one if you want to preserve its other enchantments. A grindstone
          removes all non-curse enchantments together, including Power and Unbreaking.</p>
        <p>For an alternative to bows, compare Multishot and Piercing in the
          {" "}<Link className="inline-link" href="/minecraft-enchantments">enchantment finder</Link>.</p>
      </section>
      <RulesNote />
    </article>
  );
}
