import Link from "next/link";
import { GuideShot } from "@/components/guide-shot";
import { GearPixel } from "@/components/icons/gear-pixel";
import { siteConfig } from "@/lib/site-config";
import { AnvilOrder } from "@/features/gear-guides/anvil-order";
import { makeGearPlan } from "@/features/gear-guides/gear-plans";
import { gearMetadata, GuideTrail, RulesNote } from "@/features/gear-guides/guide-info";
import styles from "@/features/gear-guides/gear.module.css";

const guide = {
  title: "Best Minecraft Sword Enchantments & Anvil Order",
  description: "Build a seven-book Java sword for 49 levels. Compare Sharpness V and Smite V damage, leave off Knockback, and check each anvil step as you go.",
  path: "/minecraft-sword-enchantments",
  label: "Sword enchantments",
};
export const metadata = gearMetadata(guide);

export default async function SwordEnchantmentsPage() {
  const smite = ["sharpness", { enchantmentId: "smite", level: 5 }] as const;
  const [sharp, closeSharp, undead, closeUndead] = await Promise.all([
    makeGearPlan("maxed_sword"),
    makeGearPlan("maxed_sword", { omit: "knockback" }),
    makeGearPlan("maxed_sword", { replace: smite }),
    makeGearPlan("maxed_sword", { replace: smite, omit: "knockback" }),
  ]);
  return (
    <article className="guide-page field-guide page-width">
      <GuideTrail guide={guide} />
      <header className="guide-header">
        <span className="guide-header-icon"><GearPixel itemId="sword" /></span>
        <span className="section-kicker">JAVA {siteConfig.gameVersion} · COMBAT</span>
        <h1>Best Minecraft Sword Enchantments</h1>
        <p className="page-lede">
          Choose Sharpness V for a sword you carry everywhere. Pick Smite V for a zombie or
          skeleton farm. Both seven-book builds cost {sharp.total} levels across seven merges,
          with a highest step of {sharp.peak}. <a href="#sharpness-vs-smite">Compare hit damage</a>.
        </p>
      </header>
      <AnvilOrder title="Sword enchantment order" source="sword_enchantments" optionalBook="Knockback II"
        choices={[
          { name: "Sharpness V", purpose: "Mixed mobs and players", full: sharp, lighter: closeSharp },
          { name: "Smite V", purpose: "Undead and the Wither", full: undead, lighter: closeUndead },
        ]} />

      <section id="sharpness-vs-smite">
        <h2>Sharpness vs Smite in Java</h2>
        <p>On a fully charged hit, Sharpness adds 1 damage point at level I and half a point for each later level.
          Smite adds 2.5 points per level against undead targets. Two damage points equal one heart.</p>
        <table className={styles.damage} aria-label="Extra damage from a fully charged hit">
          <thead><tr><th scope="col">Target</th><th scope="col">Sharpness V</th><th scope="col">Smite V</th></tr></thead>
          <tbody>
            <tr><th scope="row">Zombie, skeleton, phantom or Wither</th><td>+3</td><td><strong>+12.5</strong></td></tr>
            <tr><th scope="row">Creeper, enderman or player</th><td><strong>+3</strong></td><td>0</td></tr>
          </tbody>
        </table>
        <p>These are enchantment bonuses before armor and other modifiers. Sharpness, Smite and Bane of
          Arthropods are mutually exclusive. If your sword already has one, start with a second sword for a
          different damage type.</p>
      </section>

      <section>
        <h2>What else goes on a maxed sword?</h2>
        <div className={styles.notes}>
          <div><h3>Looting III and Sweeping Edge III</h3>
            <p>Looting improves eligible mob drops. Sweeping Edge strengthens the sweep that hits nearby targets.
              Keep friendly mobs out of reach when you fight a crowd.</p></div>
          <div><h3>Fire Aspect II and Knockback II</h3>
            <p>Fire Aspect ignites targets. Knockback buys room near a creeper but can push a mob out of reach.
              Skip it for close fights and the fresh-book order drops to {closeSharp.total} levels.</p></div>
          <div><h3>Unbreaking III and Mending</h3>
            <p>Unbreaking reduces durability loss. Hold the damaged sword while collecting XP orbs so Mending
              can repair it. These two enchantments work together.</p></div>
        </div>
      </section>

      <GuideShot shot="sword-challenge">
        <h2>Can you make the sword for {sharp.total} levels?</h2>
        <p>The first move is Looting III on a fresh sword. Find the three book pairs that keep the
          remaining six merges under the Survival limit, then challenge a friend.</p>
        <Link href="/minecraft-anvil-challenge#maxed_sword">Play the maxed sword challenge →</Link>
      </GuideShot>
      <section>
        <h2>Already have Sharpness IV?</h2>
        <p>A Sharpness IV sword and a Sharpness IV book make Sharpness V. If you made the book by
          combining two fresh Sharpness III books, set its prior work to 1. Open Inventory Plan,
          enter the sword’s existing enchantments and add only the books you still need.</p>
        <p>Check the <Link className="inline-link" href="/minecraft-prior-work-penalty">prior work penalty</Link> if
          the preview costs more than expected. For a ranged backup, compare
          {" "}<Link className="inline-link" href="/minecraft-infinity-vs-mending">Infinity and Mending bows</Link>.</p>
      </section>
      <RulesNote />
    </article>
  );
}
