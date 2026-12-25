import type { Metadata } from "next";
import Link from "next/link";
import { GuideCta } from "@/components/guide-cta";
import { GuideLinks } from "@/components/guide-links";
import { GuideShot } from "@/components/guide-shot";
import { dataMetadata } from "@/data/java/catalog";
import { AnvilArtwork, AnvilWalkthrough, AnvilWorkshop } from "@/features/anvil-guide/anvil-workshop";
import styles from "@/features/anvil-guide/anvil-guide.module.css";
import { formatIsoDate } from "@/lib/date-format";
import { secondaryPageMetadata } from "@/lib/seo";

const title = "Minecraft Anvil Too Expensive? Check the Cost & Fix the Order";
const description =
  "Java Survival blocks anvil merges at 40 levels, even with more XP. Check both slots to see if a fresh book or a different order can save your gear.";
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
          More XP cannot bypass the cap. Check both slots before spending a book.
          Reordering <a href="#too-expensive-example">seven fresh books</a> cuts the
          highest cost from 65 to 16 levels on a new pair of boots.
        </p>
      </header>

      <AnvilWorkshop source="too_expensive" />

      <section>
        <h2>How to fix Too Expensive</h2>
        <div className={styles.modes}>
          <div>
            <h3>I still have separate books</h3>
            <p>
              Preview both directions before combining books. The enchantments on the right
              determine the transfer cost. For the <Link className="inline-link" href="/minecraft-boots-enchantments">boots build</Link>,
              apply Soul Speed III first and pair Thorns III with Mending I.
            </p>
          </div>
          <div>
            <h3>I already combined my gear</h3>
            <p>
              Check the <Link className="inline-link" href="/minecraft-prior-work-penalty#rename-check">rename price</Link> of
              each input separately. Try a fresh copy of a costly book. If the gear has prior
              work 6 or higher, every book merge is blocked. Keep it as it is or build a replacement.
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
            <summary>Can you bypass Too Expensive in Survival?</summary>
            <p>No. Creative mode can bypass the cap. In Java Survival each merge must cost 39 levels or less, even if you have 100 levels saved up.</p>
          </details>
          <details>
            <summary>Can I rename my item to reset the price?</summary>
            <p>No. A rename on its own costs at most 39 levels and leaves the item’s prior work unchanged. Adding a name while combining items can push the price over the limit.</p>
          </details>
          <details>
            <summary>Can I reset the penalty and keep Mending?</summary>
            <p>No. A <Link href="/minecraft-prior-work-penalty#grindstone-reset">grindstone reset</Link> strips all ordinary enchantments, including Mending. Leave your item out of the grindstone if you want to keep them.</p>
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
