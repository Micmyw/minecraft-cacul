import type { Metadata } from "next";
import { GuideCta } from "@/components/guide-cta";
import { GuideLinks } from "@/components/guide-links";
import { GuideShot } from "@/components/guide-shot";
import { dataMetadata } from "@/data/java/catalog";
import { AnvilArtwork, AnvilWalkthrough, AnvilWorkshop } from "@/features/anvil-guide/anvil-workshop";
import styles from "@/features/anvil-guide/anvil-guide.module.css";
import { formatIsoDate } from "@/lib/date-format";
import { secondaryPageMetadata } from "@/lib/seo";

const title = "Minecraft Anvil Too Expensive – Causes and Fixes";
const description =
  "See why a Minecraft anvil says Too Expensive, how the 40-level Survival limit works, and when a better enchantment order can fix it.";
const pathname = "/minecraft-anvil-too-expensive";

export const metadata: Metadata = {
  ...secondaryPageMetadata(title, description, pathname, true),
  title: { absolute: title },
};

export default function TooExpensivePage() {
  return (
    <article className="guide-page page-width field-guide">
      <header className={`guide-header ${styles.cover}`}>
        <AnvilArtwork gear="boots" />
        <span className="section-kicker">JAVA EDITION · SURVIVAL LIMIT</span>
        <h1>Minecraft Anvil Too Expensive</h1>
        <p className="page-lede">
          In Survival, Too Expensive appears when a single anvil operation costs 40 levels or more.
          Even with 100 levels saved up, you can spend only 39 at a time.
          In the <a href="#too-expensive-example">seven-book boots example</a>, reordering
          cuts the highest price from 65 to 16 levels.
        </p>
      </header>

      <AnvilWorkshop source="too_expensive" />

      <section>
        <h2>How to fix Too Expensive</h2>
        <div className={styles.modes}>
          <div>
            <h3>I still have separate books</h3>
            <p>
              Try the costliest enchantment on fresh gear first. Pair smaller books before
              they touch the item. When combining two books, preview both directions.
              The enchantments on the right determine the transfer cost.
            </p>
          </div>
          <div>
            <h3>I already combined my gear</h3>
            <p>
              Check each input’s prior work. Try a fresh copy of a heavily worked book.
              If the gear alone has prior work 6, every book merge is blocked.
              Keep the build as it is or start over with fresh gear.
            </p>
          </div>
        </div>
      </section>

      <GuideShot shot="boots-result" reverse />
      <AnvilWalkthrough source="too_expensive" />

      <section>
        <h2>Too Expensive FAQ</h2>
        <div className="faq-list guide-faq">
          <details>
            <summary>Is the limit 39 or 40 levels?</summary>
            <p>A 39-level combine works if you have enough levels. A 40-level combine is blocked in Survival. Creative mode can bypass that cap.</p>
          </details>
          <details>
            <summary>Can more XP fix a red anvil cost?</summary>
            <p>If the anvil shows a price in red, earning enough levels can help. If it says Too Expensive, earning more XP will never reduce the price.</p>
          </details>
          <details>
            <summary>Can I remove the penalty without losing enchantments?</summary>
            <p>A grindstone clears prior work on an uncursed item by stripping the enchantments. To keep your current enchantments, try a less worked book or skip the new addition.</p>
          </details>
          <details>
            <summary>Why does a 66-level boots plan still work?</summary>
            <p>The seven steps cost 12, 2, 16, 4, 14, 3 and 15 levels. The highest price you need to pay at once is 16. You can earn more XP between steps.</p>
          </details>
        </div>
      </section>

      <p className="guide-verification">Verified for Java Edition {dataMetadata.gameVersion} on {formatIsoDate(dataMetadata.verifiedAt)}.</p>
      <GuideCta source="too_expensive" />
      <GuideLinks current="too-expensive" />
    </article>
  );
}
