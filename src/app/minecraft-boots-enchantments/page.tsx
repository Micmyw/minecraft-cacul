import Link from "next/link";
import { GuideShot } from "@/components/guide-shot";
import { GearPixel } from "@/components/icons/gear-pixel";
import { siteConfig } from "@/lib/site-config";
import { AnvilOrder } from "@/features/gear-guides/anvil-order";
import { makeGearPlan } from "@/features/gear-guides/gear-plans";
import { gearMetadata, GuideTrail, RulesNote } from "@/features/gear-guides/guide-info";
import styles from "@/features/gear-guides/gear.module.css";

const guide = {
  title: "Best Minecraft Boots Enchantments & Anvil Order",
  description: "Compare Depth Strider and Frost Walker boots in Java. Add or remove Thorns III, see the cost of each merge and follow the seven-book anvil order.",
  path: "/minecraft-boots-enchantments",
  label: "Boot enchantments",
};
export const metadata = gearMetadata(guide);

export default async function BootsEnchantmentsPage() {
  const frost = ["depth_strider", { enchantmentId: "frost_walker", level: 2 }] as const;
  const [water, lightWater, ice, lightIce] = await Promise.all([
    makeGearPlan("survival_boots"),
    makeGearPlan("survival_boots", { omit: "thorns" }),
    makeGearPlan("survival_boots", { replace: frost }),
    makeGearPlan("survival_boots", { replace: frost, omit: "thorns" }),
  ]);
  return (
    <article className="guide-page field-guide page-width">
      <GuideTrail guide={guide} />
      <header className="guide-header">
        <span className="guide-header-icon"><GearPixel itemId="boots" /></span>
        <span className="section-kicker">JAVA {siteConfig.gameVersion} · SURVIVAL</span>
        <h1>Best Minecraft Boots Enchantments</h1>
        <p className="page-lede">
          Start with Protection IV and Feather Falling IV. They stack on the same boots.
          Choose <a href="#depth-strider-vs-frost-walker">Depth Strider III for swimming or Frost Walker II for crossing water on foot</a>.
          Soul Speed III works with either.
        </p>
      </header>
      <AnvilOrder title="Boots enchantment order" source="boots_enchantments" optionalBook="Thorns III"
        choices={[
          { name: "Depth Strider III", purpose: "Move through water", full: water, lighter: lightWater },
          { name: "Frost Walker II", purpose: "Freeze a path on the surface", full: ice, lighter: lightIce },
        ]} />
      <section id="depth-strider-vs-frost-walker">
        <h2>Depth Strider vs Frost Walker</h2>
        <div className={styles.notes}>
          <div><h3>Ocean monuments</h3>
            <p>Take Depth Strider III. It reduces the slowdown while you move underwater. For more time
              below the surface, put Respiration on your helmet.</p></div>
          <div><h3>Rivers and lakes</h3>
            <p>Take Frost Walker II. While your feet are on the ground, nearby water source blocks
              with air above can turn into temporary ice. Avoid wearing these boots beside open irrigation channels.</p></div>
          <div><h3>Scouting the Nether</h3>
            <p>Add Soul Speed III to move faster on soul sand and soul soil. Keep Unbreaking III
              and Mending to help cover the extra wear. Frost Walker does not turn lava into a path.</p></div>
        </div>
        <p>Depth Strider and Frost Walker exclude each other. To switch often, keep a second pair of boots.
          Combining the two books in a different order cannot bypass the conflict.</p>
      </section>
      <GuideShot shot="boots-result" reverse>
        <h2>Why {water.total} levels works in Survival</h2>
        <p>Apply Soul Speed III first. Pair Thorns III with Mending before using that book on the boots.
          This keeps the largest charge at {water.peak} levels. Adding seven books directly can push
          the last step past 39, even when you have enough XP.</p>
        <Link href="/minecraft-anvil-challenge#survival_boots">Try the seven-book boots challenge →</Link>
      </GuideShot>
      <section>
        <h2>Is Thorns III worth it?</h2>
        <p>Thorns can damage an attacker, but triggering it costs extra durability. If you mainly explore
          or want to transport a hostile mob safely, leave it off. The two six-book orders cost
          {" "}{lightWater.total} levels with Depth Strider and {lightIce.total} with Frost Walker.
          Both peak at {lightWater.peak} levels.</p>
        <p>Build the cheaper pair only if you plan to keep it that way. A later Thorns book goes on
          already worked boots, so it can cost more than including it from the start.</p>
      </section>
      <section>
        <h2>Can I use Feather Falling with Fire Protection?</h2>
        <p>Yes. Feather Falling IV reduces fall damage and fits alongside any one protection type.
          Pick one of Protection, Fire Protection, Blast Protection or Projectile Protection.
          Replace Protection IV in the calculator if you need a specialist pair.</p>
        <p>For boots you have already repaired, check the
          {" "}<Link className="inline-link" href="/minecraft-anvil-too-expensive">Too Expensive example</Link> before combining more books.</p>
      </section>
      <RulesNote />
    </article>
  );
}
